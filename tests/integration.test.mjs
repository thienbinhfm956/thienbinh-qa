import test from 'node:test';
import assert from 'node:assert/strict';
import {columns,generateDraft,example} from '../lib/cases.mjs';
import {checkLark,publishLark,generateAI} from '../lib/providers.mjs';
const rows=generateDraft(example);
const input={suite:{id:'sample-1234',name:example.screen,rows},appId:'cli_mocked',secret:'fixture',url:'https://demo.larksuite.com/sheets/sample'};
function larkFixture(){
  const state={tabs:[],rows:[],writes:0,failAfter:false,failBefore:false};
  async function transport(url,opts){
    const path=new URL(url).pathname,body=opts.body&&JSON.parse(opts.body);
    const ok=data=>Response.json({code:0,data});
    if(path.endsWith('/tenant_access_token/internal'))return Response.json({code:0,tenant_access_token:'fixture-token'});
    assert.equal(opts.headers.Authorization,'Bearer fixture-token');
    if(path.endsWith('/get_node'))return ok({node:{obj_type:'sheet',obj_token:'sample'}});
    if(path.endsWith('/sheets/query'))return ok({sheets:state.tabs});
    if(path.endsWith('/sheets_batch_update')){state.tabs.push({sheet_id:'one',title:body.requests[0].addSheet.properties.title,grid_properties:{row_count:10,column_count:20}});return ok({replies:[{addSheet:{properties:{sheetId:'one'}}}]});}
    if(path.endsWith('/dimension_range')){assert.equal(body.dimension.majorDimension,'ROWS');state.tabs[0].grid_properties.row_count+=body.dimension.length;return ok({});}
    if(path.includes('/values/')){assert.ok(state.tabs[0].grid_properties.row_count>=rows.length+6);assert.equal(new URL(url).searchParams.get('valueRenderOption'),'ToString');return ok({valueRange:{values:state.rows}});}
    if(path.endsWith('/values')&&opts.method==='PUT'){
      if(state.failBefore){state.failBefore=false;throw Error('interrupted');}
      assert.equal(body.valueRange.range,'one!A6:Q15');state.writes++;state.rows=body.valueRange.values;
      if(state.failAfter){state.failAfter=false;throw Error('response lost');}
      return ok({});
    }
    assert.fail('Unexpected Lark call '+path);
  }
  return {state,transport};
}
test('A6:Q6 header, 9 example cases and correct integer boundaries',()=>{
  assert.equal(columns.length,17);assert.equal(rows.length,9);assert.equal(rows.at(-1).No,9);
  assert.deepEqual(rows.filter(r=>r.TestType==='Giá trị biên').map(r=>r['Test Data']),['Tỷ lệ chiết khấu = 1%','Tỷ lệ chiết khấu = 30%']);
  assert.ok(rows.every(r=>r.Status==='ToDo'&&r.Actual===''));
});
test('Lark checks link, publishes and rechecks same snapshot without a second write',async()=>{
  const {state,transport}=larkFixture();
  assert.equal((await checkLark({...input,url:'https://demo.larksuite.com/wiki/node'},transport)).count,0);
  const first=await publishLark(input,transport);assert.equal(first.count,9);assert.deepEqual(state.rows[0],columns);assert.equal(state.rows[1].length,17);
  assert.equal((await publishLark(input,transport)).existing,true);assert.equal(state.tabs.length,1);assert.equal(state.writes,1);
});
test('recover from interrupted export on either side of writing values',async()=>{
  for(const fault of ['failBefore','failAfter']){
    const {state,transport}=larkFixture();state[fault]=true;await assert.rejects(()=>publishLark(input,transport));
    const again=await publishLark(input,transport);assert.equal(again.count,9);assert.equal(state.tabs.length,1);assert.equal(state.writes,1);
  }
});
test('a manually changed range is preserved',async()=>{
  const {state,transport}=larkFixture();await publishLark(input,transport);
  state.rows[1][9]='Kết quả QC nhập ở Lark';await assert.rejects(()=>publishLark(input,transport),{status:409});assert.equal(state.writes,1);
});
test('reader is denied and unsupported document URLs do not get sent',async()=>{
  await assert.rejects(()=>checkLark({...input,url:'https://example.com/sheets/x'},()=>assert.fail()),/link Lark/);
  await assert.rejects(()=>checkLark(input,async()=>Response.json({code:403,msg:'denied'})),/403/);
});
test('AI passes scope and style, validates rows and resets run fields',async()=>{
  const picks=['Function/Scenario','TestCase','TestType','Precondition','Steps','Test Data','Expect','Note'];
  const out=Object.fromEntries(picks.map(k=>[k,rows[0][k]]));
  const result=await generateAI({form:example,key:'fixture',style:'Đánh số bước.'},async(url,opt)=>{
    assert.equal(new URL(url).host,'generativelanguage.googleapis.com');assert.equal(opt.headers['x-goog-api-key'],'fixture');
    const payload=JSON.parse(JSON.parse(opt.body).contents[0].parts[0].text);assert.deepEqual(payload.scope,example.groups);assert.equal(payload.styleSample,'Đánh số bước.');
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify([{...out,Status:'Passed',Actual:'unexpected'}])}]}}]});
  });assert.equal(result[0].Actual,'');assert.equal(result[0].Status,'ToDo');
});
