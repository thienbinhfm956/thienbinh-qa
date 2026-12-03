"use client";
import { useState, useEffect, useRef } from "react";
import {
  Layers3,
  SquarePen,
  FolderOpen,
  Table2,
  Cable,
  ChevronRight,
  Check,
  BookOpen,
  FileText,
  Sparkles,
  SlidersHorizontal,
  CircleCheck,
  TriangleAlert,
  ListChecks,
  FileSpreadsheet,
  Link2,
  Upload,
  Download,
  ClipboardList,
  Search,
  Plus,
  Copy,
  X,
  Pencil,
  Save,
  Clock,
  Columns3,
  Rows3,
  ExternalLink,
  Zap,
  Menu,
  Beaker,
  Braces,
  Monitor,
  Trash2,
  FolderClosed,
  CheckCheck,
  ChevronDown,
  FlaskConical,
  Paperclip,
} from "lucide-react";
import {
  columns,
  meanings,
  statuses,
  groups,
  example,
  generateDraft,
  validateForm,
  emptyRow,
} from "../lib/cases.mjs";
import { makeWorkbook } from "../lib/excel.mjs";
const blank = {
  screen: "",
  spec: "",
  task: "",
  qc: "",
  groups: [...groups],
  mode: "rules",
};
const initial = {
  form: blank,
  suites: [],
  active: "",
  style: "",
  styleName: "",
};
const navs = [
  ["editor", "Soạn testcase", SquarePen],
  ["sets", "Bộ testcase", FolderOpen],
  ["template", "Biểu mẫu", Table2],
  ["connections", "Kết nối", Cable],
];
const scopeIcons = [CircleCheck, TriangleAlert, Braces];
const cacheKey = "casework-studio.v1";
const uid = () => crypto.randomUUID();
function Logo() {
  return (
    <svg
      viewBox="0 0 42 42"
      width="40"
      height="40"
      fill="none"
      aria-hidden="true"
    >
      <path d="M3 10 21 2 39 10 21 19z" fill="#aff3c4" />
      <path d="M3 17 9 14l12 6 12-6 6 3-18 9z" fill="#76d8ae" />
      <path d="M3 25 9 22l12 6 12-6 6 3-18 9z" fill="#4cb892" />
    </svg>
  );
}
function LarkLogo() {
  return (
    <svg aria-hidden="true" width="29" height="29" viewBox="0 0 32 32">
      <path fill="#1f83f6" d="M3 9c4 2 8 1 12-2l10-5c-2 6-6 11-13 14L4 19z" />
      <path fill="#19bda3" d="m3 10 11 7 14 1-9 8-8-1-5-6z" />
      <path fill="#23b6ec" d="m12 17 16 1-8 4-6-1z" />
    </svg>
  );
}
function Tag({ children, color = "neutral" }) {
  return <span className={"tag " + color}>{children}</span>;
}
function Modal({ title, close, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal();
    return () => {
      if (d.open) d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "modal wide" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="modalHead">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Đóng">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function SheetArt() {
  return (
    <div className="sheetArt" aria-label="Minh họa biểu mẫu bảng tính">
      <div className="ghostSheet" />
      <div className="paper">
        <div className="paperhead">
          <FileSpreadsheet size={14} />
          <b>Testcase</b>
          <span>· · ·</span>
        </div>
        <div className="minigrid">
          <i />
          <i>A</i>
          <i>B</i>
          <i>C</i>
          <i>D</i>
          <i>6</i>
          <b>No</b>
          <b>Screen</b>
          <b>TestCase</b>
          <b>Status</b>
          {[7, 8, 9].map((n) => (
            <div className="miniline" key={n}>
              <i>{n}</i>
              <em>{n - 6}</em>
              <em>
                <u />
              </em>
              <em>
                <u />
              </em>
              <em>
                <small />
              </em>
            </div>
          ))}
        </div>
      </div>
      <div className="artTag">
        <span />
        .XLSX
      </div>
    </div>
  );
}
function TemplateCard({ go }) {
  return (
    <section className="card templateCard">
      <SheetArt />
      <div className="tplBody">
        <div className="inlineTitle">
          <FileSpreadsheet />
          <h2>Biểu mẫu testcase</h2>
        </div>
        <p className="sub">Cấu trúc theo mẫu của team QA.</p>
        <dl className="kv">
          <div>
            <dt>Phạm vi cột</dt>
            <dd>
              A – Q <span>·</span> 17 cột
            </dd>
          </div>
          <div>
            <dt>Dòng tiêu đề</dt>
            <dd>06</dd>
          </div>
          <div>
            <dt>Bắt đầu dữ liệu</dt>
            <dd>07</dd>
          </div>
        </dl>
        <button className="link" onClick={() => go("template")}>
          Xem cấu trúc mẫu <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}
async function api(action, body) {
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...body }),
  });
  let data;
  try {
    data = await r.json();
  } catch {
    throw Error("Phiên làm việc gián đoạn. Hãy tải lại trang rồi thử lại.");
  }
  if (!r.ok || !Object.hasOwn(data, "result"))
    throw Error(data.error || "Không thể hoàn tất thao tác.");
  return data.result;
}
function download(s) {
  const bytes = makeWorkbook(s),
    url = URL.createObjectURL(
      new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    (s.name.replace(/[\\/:*?"<>|]/g, " ").trim() || "Testcase") + ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export default function Studio() {
  const [st, set] = useState(initial),
    [ready, setReady] = useState(false),
    [stored, setStored] = useState(true);
  const [page, setPage] = useState("editor"),
    [menu, setMenu] = useState(false),
    [dialog, setDialog] = useState(""),
    [edit, setEdit] = useState(null);
  const [toast, msg] = useState(""),
    [problem, err] = useState(""),
    [busy, setBusy] = useState(""),
    [search, filter] = useState("");
  const [creds, credentials] = useState({
      url: "",
      appId: "",
      secret: "",
      key: "",
      model: "gemini-3.5-flash-lite",
    }),
    [connected, connect] = useState(false),
    [report, setReport] = useState(null);
  const fileRef = useRef(null),
    timer = useRef(),
    run = useRef(false),
    specRef = useRef(null),
    previewRef = useRef(null),
    screenRef = useRef(null);
  const suite = st.suites.find((s) => s.id === st.active),
    f = st.form;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.form && Array.isArray(d.suites))
          set({ ...initial, ...d, form: { ...blank, ...d.form } });
      }
    } catch {
      setStored(false);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(cacheKey, JSON.stringify(st));
        setStored(true);
      } catch {
        setStored(false);
      }
  }, [st, ready]);
  function flash(s) {
    msg(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(""), 4200);
  }
  function go(p) {
    setPage(p);
    setMenu(false);
    err("");
    filter("");
    setDialog("");
    window.scrollTo({ top: 0 });
  }
  function show(k) {
    err("");
    setDialog(k);
  }
  function form(k, v) {
    set((s) => ({ ...s, form: { ...s.form, [k]: v } }));
  }
  function updateCred(k, v) {
    credentials((c) => ({ ...c, [k]: v }));
    if (["url", "appId", "secret"].includes(k)) {
      connect(false);
      setReport(null);
    }
  }
  function patchSuite(next) {
    set((s) => ({
      ...s,
      suites: s.suites.map((x) => (x.id === next.id ? next : x)),
    }));
  }
  async function job(name, fn) {
    if (run.current) return;
    run.current = true;
    setBusy(name);
    err("");
    try {
      await fn();
    } catch (e) {
      err(e.message || "Vui lòng thử lại.");
    } finally {
      run.current = false;
      setBusy("");
    }
  }
  function generate(e) {
    e.preventDefault();
    job("generate", async () => {
      validateForm(f);
      const rows =
        f.mode === "ai"
          ? await api("generate", {
              form: f,
              key: creds.key,
              model: creds.model,
              style: st.style,
            })
          : generateDraft(f);
      const next = {
        id: uid(),
        name: f.screen.trim(),
        task: f.task.trim(),
        qc: f.qc.trim(),
        created: new Date().toISOString(),
        form: { ...f },
        rows,
      };
      set((s) => ({ ...s, active: next.id, suites: [next, ...s.suites] }));
      setReport(null);
      flash("Đã tạo " + rows.length + " testcase.");
      setTimeout(
        () =>
          previewRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        100,
      );
    });
  }
  function setExample() {
    set((s) => ({ ...s, form: { ...example, groups: [...groups] } }));
    setDialog("");
    err("");
    flash("Đã điền ví dụ tạo phiếu chiết khấu.");
  }
  function useExample() {
    if (f.spec.trim() || f.screen.trim() || f.qc.trim() || f.task.trim())
      show("example");
    else setExample();
  }
  function pickSuite(s) {
    set((d) => ({ ...d, active: s.id, form: { ...blank, ...s.form } }));
    setReport(null);
    go("editor");
    setTimeout(
      () => previewRef.current?.scrollIntoView({ behavior: "smooth" }),
      100,
    );
  }
  function copySuite(s) {
    const id = uid(),
      name = s.name.slice(0, 108) + " (bản sao)";
    const dup = {
      ...s,
      id,
      name,
      form: { ...s.form, screen: name },
      created: new Date().toISOString(),
      rows: s.rows.map((r) => ({ ...r })),
    };
    set((d) => ({
      ...d,
      suites: [dup, ...d.suites],
      form: dup.form,
      active: id,
    }));
    flash("Đã nhân bản bộ testcase.");
  }
  function editCase(i) {
    setEdit({ i, row: { ...suite.rows[i] } });
    show("case");
  }
  function newCase() {
    setEdit({
      i: -1,
      row: {
        ...emptyRow(),
        Screen: suite.name,
        Task: suite.task,
        QC: suite.qc,
        TestType: groups[0],
      },
    });
    show("case");
  }
  function saveCase(e) {
    e.preventDefault();
    if (!edit.row.TestCase.trim() || !edit.row.Expect.trim())
      return err("Nhập tiêu đề và kết quả mong đợi.");
    const rows = [...suite.rows];
    if (edit.i < 0) rows.push(edit.row);
    else rows[edit.i] = edit.row;
    patchSuite({ ...suite, rows: rows.map((r, i) => ({ ...r, No: i + 1 })) });
    setDialog("");
    setReport(null);
    flash("Đã lưu testcase.");
  }
  function exportExcel() {
    try {
      download(suite);
      flash("Đã xuất file Excel.");
    } catch (e) {
      err(e.message);
    }
  }
  async function importStyle(file) {
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name) || file.size > 60000)
      return err("Chọn file .md hoặc .txt tối đa 60 KB.");
    const content = (await file.text()).trim();
    if (!content || content.length > 12000)
      return err("Mẫu văn phong cần từ 1 đến 12.000 ký tự.");
    set((s) => ({ ...s, style: content, styleName: file.name }));
    err("");
    flash("Đã cập nhật mẫu văn phong.");
  }
  function navButton(item) {
    const [k, label, Icon] = item;
    return (
      <button
        key={k}
        className={"navbtn " + (page === k ? "active" : "")}
        aria-current={page === k ? "page" : undefined}
        onClick={() => go(k)}
      >
        <Icon size={19} />
        <span>{label}</span>
        {k === "sets" && st.suites.length > 0 && (
          <small>{st.suites.length}</small>
        )}
      </button>
    );
  }
  const label = navs.find((n) => n[0] === page)[1];
  function connectionFields() {
    return (
      <>
        <label>
          Link bảng tính Lark
          <input
            type="url"
            value={creds.url}
            onChange={(e) => updateCred("url", e.target.value)}
            placeholder="https://team.larksuite.com/sheets/…"
            autoComplete="off"
          />
        </label>
        <div className="two">
          <label>
            App ID
            <input
              value={creds.appId}
              onChange={(e) => updateCred("appId", e.target.value)}
              placeholder="cli_…"
              autoComplete="off"
            />
          </label>
          <label>
            App Secret
            <input
              type="password"
              value={creds.secret}
              autoComplete="off"
              onChange={(e) => updateCred("secret", e.target.value)}
              placeholder="Nhập App Secret"
            />
          </label>
        </div>
      </>
    );
  }
  const errorBox = problem && (
    <div className="errorBox" role="alert">
      <TriangleAlert size={17} />
      <span>{problem}</span>
    </div>
  );
  const exportButtons = (
    <>
      <button className="btn" onClick={exportExcel}>
        <Download />
        Excel
      </button>
      <button
        className="btn primary"
        onClick={() => {
          setReport(null);
          show("publish");
        }}
      >
        <Link2 />
        Ghi vào Lark
      </button>
    </>
  );
  return (
    <div className="shell">
      {menu && (
        <button
          className="scrim"
          aria-label="Thu gọn điều hướng"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={"sidebar " + (menu ? "opened" : "")}>
        <div className="brand">
          <Logo />
          <span>Casework</span>
        </div>
        <div className="workspaceBlock">
          <span className="qaTile">QA</span>
          <div>
            <b>QA Workspace</b>
            <small>Không gian cá nhân</small>
          </div>
        </div>
        <nav>
          <div className="navCaption">KHÔNG GIAN LÀM VIỆC</div>
          {navs.slice(0, 3).map(navButton)}
          <div className="navCaption second">THIẾT LẬP</div>
          {navs.slice(3).map(navButton)}
        </nav>
        <div className="sideBottom">
          <button
            onClick={() => {
              setMenu(false);
              show("help");
            }}
          >
            <BookOpen />
            Hướng dẫn sử dụng
          </button>
          <div className="sideFoot">
            <span className="onlineDot" />
            <span>Casework Studio</span>
            <small>v1.0</small>
          </div>
        </div>
      </aside>
      <div className="body">
        <header className="top">
          <div className="crumb">
            <button
              className="icon mob"
              aria-label="Mở điều hướng"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <Layers3 size={16} />
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{label}</strong>
          </div>
          <div className="localStatus">
            <span className={"onlineDot " + (!stored ? "warn" : "")} />
            {stored ? "Lưu trên thiết bị" : "Chưa lưu trên thiết bị"}
          </div>
        </header>
        <main>
          <div className="intro">
            <h1>{page === "editor" ? "Trình soạn testcase" : label}</h1>
            <p>
              {page === "editor"
                ? "Từ yêu cầu nghiệp vụ đến bộ testcase sẵn sàng cho Lark Sheets và Excel."
                : page === "sets"
                  ? "Mở lại, chỉnh sửa và xuất các bộ testcase đã lưu trên trình duyệt này."
                  : page === "template"
                    ? "Đối chiếu cấu trúc file xuất và thiết lập văn phong cho chế độ AI."
                    : "Thiết lập Lark Sheets và dịch vụ AI cho phiên làm việc này."}
            </p>
          </div>
          {!stored && (
            <div className="errorBox">
              Bộ nhớ trình duyệt chưa lưu được thay đổi. Xuất Excel để giữ bộ
              testcase.
            </div>
          )}
          {page === "editor" && (
            <>
              <div className="workgrid">
                <section className="card compose">
                  <div className="cardHead">
                    <div className="headingGroup">
                      <span className="tile">
                        <FileText />
                      </span>
                      <h2>Yêu cầu kiểm thử</h2>
                    </div>
                    <button
                      className="lightAction"
                      type="button"
                      onClick={useExample}
                    >
                      <Beaker />
                      Dùng ví dụ
                    </button>
                  </div>
                  <form onSubmit={generate}>
                    <div className="fieldpad">
                      <label>
                        Màn hình / chức năng <b className="req">*</b>
                        <input
                          ref={screenRef}
                          value={f.screen}
                          onChange={(e) => form("screen", e.target.value)}
                          maxLength={120}
                          required
                          placeholder="Ví dụ: Tạo phiếu chiết khấu"
                        />
                      </label>
                      <label className="specLabel">
                        Mô tả yêu cầu <b className="req">*</b>
                        <textarea
                          ref={specRef}
                          required
                          minLength={8}
                          maxLength={10000}
                          value={f.spec}
                          onChange={(e) => form("spec", e.target.value)}
                          placeholder={
                            "Nhập luồng nghiệp vụ, điều kiện và kết quả mong đợi…\nMỗi quy tắc có thể viết trên một dòng."
                          }
                        />
                        <small className="counter">
                          {f.spec.length.toLocaleString("vi-VN")} / 10.000
                        </small>
                      </label>
                      <div className="two">
                        <label>
                          Mã yêu cầu <em>tùy chọn</em>
                          <input
                            value={f.task}
                            maxLength={100}
                            onChange={(e) => form("task", e.target.value)}
                            placeholder="VD: ERP-128"
                          />
                        </label>
                        <label>
                          Người kiểm thử <em>tùy chọn</em>
                          <input
                            value={f.qc}
                            maxLength={100}
                            onChange={(e) => form("qc", e.target.value)}
                            placeholder="Tên QC"
                          />
                        </label>
                      </div>
                      <fieldset>
                        <legend>Phạm vi kiểm thử</legend>
                        <div className="scope">
                          {groups.map((g, i) => {
                            const Icon = scopeIcons[i],
                              on = f.groups.includes(g);
                            return (
                              <button
                                type="button"
                                key={g}
                                aria-pressed={on}
                                className={on ? "on" : ""}
                                onClick={() =>
                                  form(
                                    "groups",
                                    on
                                      ? f.groups.filter((x) => x !== g)
                                      : [...f.groups, g],
                                  )
                                }
                              >
                                <Icon />
                                {g}
                                {on && <Check size={13} />}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                    {!dialog && errorBox}
                    <div className="formFooter">
                      <div className="mode">
                        <SlidersHorizontal />
                        <select
                          aria-label="Chế độ tạo"
                          value={f.mode}
                          onChange={(e) => form("mode", e.target.value)}
                        >
                          <option value="rules">Theo quy tắc</option>
                          <option value="ai">Gemini AI</option>
                        </select>
                        <ChevronDown />
                      </div>
                      <button
                        disabled={!!busy || !ready}
                        className="btn primary generate"
                        type="submit"
                      >
                        <Sparkles />
                        {busy === "generate" ? "Đang tạo…" : "Tạo testcase"}
                      </button>
                    </div>
                  </form>
                </section>
                <div className="rightCol">
                  <TemplateCard go={go} />
                  <section className="card larkCard">
                    <div className="larkTop">
                      <span className="larkIcon">
                        <LarkLogo />
                      </span>
                      <span className={"connected " + (connected ? "yes" : "")}>
                        <i />
                        {connected ? "Đã kết nối" : "Chưa kết nối"}
                      </span>
                    </div>
                    <h2>Lark Sheets</h2>
                    <p className="sub">
                      Ghi bộ testcase vào một tab mới trong bảng tính của bạn.
                    </p>
                    <button
                      className="btn full"
                      onClick={() => go("connections")}
                    >
                      <Link2 />
                      {connected ? "Quản lý kết nối" : "Thiết lập kết nối"}
                    </button>
                  </section>
                </div>
              </div>
              <section className="card results" ref={previewRef}>
                <div className="cardHead">
                  <div className="headingGroup">
                    <span className="tile grey">
                      <ListChecks />
                    </span>
                    <div>
                      <h2>{suite ? "Kết quả testcase" : "Bản xem trước"}</h2>
                      {suite && (
                        <p className="sub">
                          {suite.name} · {suite.rows.length} testcase
                        </p>
                      )}
                    </div>
                  </div>
                  {suite ? (
                    <div className="actions">{exportButtons}</div>
                  ) : (
                    <Tag>0 testcase</Tag>
                  )}
                </div>
                {suite ? (
                  <>
                    <div className="toolbar">
                      <span>Chọn một dòng để chỉnh sửa 17 trường.</span>
                      <button className="link" onClick={newCase}>
                        <Plus size={16} />
                        Thêm case
                      </button>
                    </div>
                    <div className="tableScroll">
                      <table className="cases">
                        <thead>
                          <tr>
                            {["No", "TestCase", "TestType", "Status", ""].map(
                              (c, i) => (
                                <th key={i}>{c}</th>
                              ),
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {suite.rows.map((r, i) => (
                            <tr key={i} onClick={() => editCase(i)}>
                              <td className="mono">
                                {String(i + 1).padStart(2, "0")}
                              </td>
                              <td>
                                <button
                                  className="caseName"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    editCase(i);
                                  }}
                                >
                                  {r.TestCase}
                                </button>
                              </td>
                              <td>
                                <Tag
                                  color={
                                    r.TestType === groups[0]
                                      ? "green"
                                      : r.TestType === groups[1]
                                        ? "amber"
                                        : "blue"
                                  }
                                >
                                  {r.TestType || "—"}
                                </Tag>
                              </td>
                              <td>
                                <Tag
                                  color={
                                    r.Status === "Failed"
                                      ? "amber"
                                      : r.Status === "Passed"
                                        ? "green"
                                        : "neutral"
                                  }
                                >
                                  {r.Status}
                                </Tag>
                              </td>
                              <td>
                                <Pencil size={14} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="emptyPreview">
                    <div className="emptyIcon">
                      <ClipboardList />
                    </div>
                    <div>
                      <b>Chưa có testcase</b>
                      <p>
                        Nhập yêu cầu và chọn “Tạo testcase” để xem kết quả tại
                        đây.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
          {page === "sets" && (
            <section className="card">
              <div className="cardHead">
                <div className="headingGroup">
                  <span className="tile">
                    <FolderOpen />
                  </span>
                  <h2>Bộ đã lưu</h2>
                  <Tag>{st.suites.length}</Tag>
                </div>
                <button
                  className="btn primary"
                  onClick={() => {
                    set((s) => ({ ...s, form: { ...blank }, active: "" }));
                    setReport(null);
                    go("editor");
                  }}
                >
                  <Plus />
                  Soạn bộ mới
                </button>
              </div>
              <div className="fieldpad">
                <div className="search">
                  <Search />
                  <input
                    aria-label="Tìm bộ testcase"
                    placeholder="Tìm tên màn hình hoặc mã yêu cầu"
                    value={search}
                    onChange={(e) => filter(e.target.value)}
                  />
                </div>
                {st.suites
                  .filter((s) =>
                    (s.name + " " + s.task)
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .map((s) => (
                    <div className="suiteRow" key={s.id}>
                      <span className="tile">
                        <FolderClosed />
                      </span>
                      <div className="grow">
                        <button
                          className="caseName"
                          onClick={() => pickSuite(s)}
                        >
                          {s.name}
                        </button>
                        <p className="sub">
                          {s.rows.length} testcase ·{" "}
                          {s.task ? s.task + " · " : ""}
                          {new Date(s.created).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <button
                        className="icon"
                        aria-label={"Nhân bản " + s.name}
                        title="Nhân bản"
                        onClick={() => copySuite(s)}
                      >
                        <Copy />
                      </button>
                      <button className="btn" onClick={() => pickSuite(s)}>
                        Mở
                      </button>
                    </div>
                  ))}
                {!st.suites.some((s) =>
                  (s.name + " " + s.task)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                ) && (
                  <div className="emptyPreview">
                    <FolderOpen />
                    <p>
                      {search
                        ? "Không tìm thấy bộ phù hợp."
                        : "Bộ testcase sẽ xuất hiện ở đây sau lần tạo đầu tiên."}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
          {page === "template" && (
            <div className="workgrid">
              <section className="card">
                <div className="cardHead">
                  <div className="headingGroup">
                    <span className="tile">
                      <Columns3 />
                    </span>
                    <h2>Cấu trúc biểu mẫu</h2>
                  </div>
                  <Tag color="green">17 cột</Tag>
                </div>
                <div className="tableScroll">
                  <table className="mapping">
                    <thead>
                      <tr>
                        <th>Cột</th>
                        <th>Tiêu đề</th>
                        <th>Ý nghĩa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {columns.map((c, i) => (
                        <tr key={c}>
                          <td className="mono">
                            {String.fromCharCode(65 + i)}
                          </td>
                          <td>
                            <b>{c}</b>
                          </td>
                          <td>{meanings[i]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <div className="rightCol">
                <section className="card">
                  <SheetArt />
                  <div className="tplBody">
                    <h2>Bố cục bảng tính</h2>
                    <dl className="kv">
                      <div>
                        <dt>Dòng tiêu đề</dt>
                        <dd>6</dd>
                      </div>
                      <div>
                        <dt>Dòng dữ liệu đầu tiên</dt>
                        <dd>7</dd>
                      </div>
                      <div>
                        <dt>Đánh số bước</dt>
                        <dd>1, 2, 3…</dd>
                      </div>
                    </dl>
                    <p className="sub">
                      Đạt → Passed · Lỗi → Failed · Bỏ qua → Closed · Chưa chạy
                      → ToDo.
                    </p>
                  </div>
                </section>
                <section className="card tplBody">
                  <h2>Mẫu văn phong AI</h2>
                  <p className="sub">
                    Tải ví dụ cách viết Steps và Expect để Gemini tham khảo khi
                    tạo case.
                  </p>
                  <input
                    type="file"
                    hidden
                    ref={fileRef}
                    accept=".md,.txt"
                    onChange={(e) => {
                      importStyle(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {st.styleName && (
                    <div className="filechip">
                      <Paperclip size={15} />
                      {st.styleName}
                      <button
                        className="icon"
                        aria-label="Gỡ mẫu văn phong"
                        onClick={() =>
                          set((s) => ({ ...s, style: "", styleName: "" }))
                        }
                      >
                        <X />
                      </button>
                    </div>
                  )}
                  <button
                    className="btn full"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload />
                    Chọn file .md / .txt
                  </button>
                  {errorBox}
                </section>
              </div>
            </div>
          )}
          {page === "connections" && (
            <div className="workgrid">
              <section className="card">
                <div className="cardHead">
                  <div className="headingGroup">
                    <span className="larkIcon">
                      <LarkLogo />
                    </span>
                    <h2>Lark Sheets</h2>
                  </div>
                  <Tag color={connected ? "green" : "neutral"}>
                    {connected ? "Đã kiểm tra" : "Chưa kết nối"}
                  </Tag>
                </div>
                <div className="fieldpad">
                  {connectionFields()}
                  <details>
                    <summary>Thiết lập ứng dụng trên Lark</summary>
                    <ol>
                      <li>
                        Tạo Custom App trong Lark Developer Console của tổ chức.
                      </li>
                      <li>
                        Cấp quyền chỉnh sửa Sheets (
                        <code>sheets:spreadsheet</code>), phát hành phiên bản và
                        hoàn tất phê duyệt của tenant.
                      </li>
                      <li>
                        Cấp cho ứng dụng quyền chỉnh sửa bảng tính đích. Với
                        link Wiki, cấp thêm quyền đọc Wiki hoặc dùng link
                        /sheets/ trực tiếp.
                      </li>
                      <li>Sao chép App ID và App Secret vào biểu mẫu này.</li>
                    </ol>
                  </details>
                  <p className="sub">
                    Thông tin kết nối chỉ giữ trong phiên đang mở.
                  </p>
                  {errorBox}
                  <button
                    disabled={!!busy}
                    className="btn primary fit"
                    onClick={() =>
                      job("check", async () => {
                        const r = await api("check", credsLark(creds));
                        connect(true);
                        flash(
                          "Đã đọc danh sách " + r.count + " tab trên Lark.",
                        );
                      })
                    }
                  >
                    <Link2 />
                    {busy === "check" ? "Đang kiểm tra…" : "Kiểm tra kết nối"}
                  </button>
                </div>
              </section>
              <section className="card aiCard">
                <div className="cardHead">
                  <div className="headingGroup">
                    <span className="tile">
                      <Sparkles />
                    </span>
                    <h2>Gemini AI</h2>
                  </div>
                </div>
                <div className="fieldpad">
                  <p className="sub">
                    Khi chọn Gemini AI, mô tả yêu cầu và mẫu văn phong được gửi
                    đến Google để sinh testcase.
                  </p>
                  <label>
                    Gemini API key
                    <input
                      type="password"
                      autoComplete="off"
                      placeholder="Nhập API key"
                      value={creds.key}
                      onChange={(e) => updateCred("key", e.target.value)}
                    />
                  </label>
                  <label>
                    Model
                    <input
                      value={creds.model}
                      onChange={(e) => updateCred("model", e.target.value)}
                    />
                  </label>
                  <button
                    className="btn fit"
                    disabled={!creds.key.trim()}
                    onClick={() => {
                      form("mode", "ai");
                      go("editor");
                      flash("Đã chọn chế độ Gemini AI.");
                    }}
                  >
                    <Sparkles />
                    Dùng Gemini AI
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
      {dialog === "case" && edit && (
        <Modal
          wide
          title={
            edit.i < 0 ? "Thêm testcase" : "Chỉnh sửa testcase " + (edit.i + 1)
          }
          close={() => setDialog("")}
        >
          <form onSubmit={saveCase}>
            <div className="editGrid">
              {columns.map((c, i) => {
                const long = [
                  "Function/Scenario",
                  "TestCase",
                  "Steps",
                  "Test Data",
                  "Precondition",
                  "Expect",
                  "Actual",
                  "Note",
                ].includes(c);
                const props = {
                  value: edit.row[c] ?? "",
                  onChange: (e) =>
                    setEdit((d) => ({
                      ...d,
                      row: { ...d.row, [c]: e.target.value },
                    })),
                  maxLength: 8000,
                };
                return (
                  <label key={c} className={long ? "long" : ""}>
                    {c} <em>{meanings[i]}</em>
                    {c === "No" ? (
                      <input
                        disabled
                        value={edit.i < 0 ? suite.rows.length + 1 : edit.i + 1}
                      />
                    ) : c === "Status" ? (
                      <select {...props}>
                        {statuses.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    ) : long ? (
                      <textarea
                        rows={c === "Steps" ? 4 : 2}
                        required={["TestCase", "Expect"].includes(c)}
                        {...props}
                      />
                    ) : (
                      <input {...props} />
                    )}
                  </label>
                );
              })}
            </div>
            {errorBox}
            <div className="modalFoot">
              <button
                type="button"
                className="btn"
                onClick={() => setDialog("")}
              >
                Hủy
              </button>
              <button className="btn primary">
                <Save />
                Lưu testcase
              </button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === "publish" && suite && (
        <Modal
          title="Ghi vào Lark Sheets"
          close={() => {
            if (!busy) setDialog("");
          }}
        >
          <div className="fieldpad">
            <div className="exportSummary">
              <FileSpreadsheet />
              <div>
                <strong>{suite.name}</strong>
                <p>{suite.rows.length} testcase · 17 cột · dữ liệu từ dòng 7</p>
              </div>
            </div>
            {report ? (
              <>
                <div className="successBox">
                  <CheckCheck />
                  Đã xác minh {report.count} testcase trên Lark.
                </div>
                <p className="sub">
                  Tab {report.title} · Vùng {report.range}
                </p>
                <a
                  className="btn primary fit"
                  href={report.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Mở tab trong Lark <ExternalLink />
                </a>
              </>
            ) : (
              <>
                {connectionFields()}
                <p className="sub">
                  Tool tạo tab riêng cho phiên bản này. Gửi lại cùng nội dung sẽ
                  kiểm tra tab đã ghi.
                </p>
                {errorBox}
                <button
                  disabled={!!busy}
                  className="btn primary fit"
                  onClick={() =>
                    job("publish", async () => {
                      const r = await api("publish", {
                        ...credsLark(creds),
                        suite: {
                          id: suite.id,
                          name: suite.name,
                          rows: suite.rows,
                        },
                      });
                      connect(true);
                      setReport(r);
                    })
                  }
                >
                  <Upload />
                  {busy === "publish"
                    ? "Đang ghi và kiểm tra…"
                    : "Ghi " + suite.rows.length + " testcase"}
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
      {dialog === "example" && (
        <Modal title="Dùng yêu cầu ví dụ?" close={() => setDialog("")}>
          <div className="fieldpad">
            <p>
              Nội dung biểu mẫu đang soạn sẽ được thay bằng yêu cầu tạo phiếu
              chiết khấu.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => setDialog("")}>
                Quay lại
              </button>
              <button className="btn primary" onClick={setExample}>
                Dùng ví dụ
              </button>
            </div>
          </div>
        </Modal>
      )}
      {dialog === "help" && (
        <Modal title="Hướng dẫn sử dụng" close={() => setDialog("")}>
          <ol className="helpList">
            <li>
              <b>Nhập yêu cầu</b>
              <p>
                Điền tên màn hình, mô tả từng quy tắc trên một dòng hoặc chọn
                Dùng ví dụ.
              </p>
            </li>
            <li>
              <b>Tạo và duyệt testcase</b>
              <p>
                Chọn phạm vi, bấm Tạo testcase rồi mở từng dòng để chỉnh Steps,
                Expect, Actual và Status. Mỗi lần tạo cho ra một bộ mới.
              </p>
            </li>
            <li>
              <b>Xuất kết quả</b>
              <p>
                Chọn Excel để tải .xlsx hoặc Ghi vào Lark để tạo tab trong bảng
                tính. Tìm lại bản đã soạn tại Bộ testcase trên cùng trình duyệt.
              </p>
            </li>
          </ol>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <CircleCheck />
          {toast}
        </div>
      )}
    </div>
  );
}
function credsLark({ url, appId, secret }) {
  return { url: url.trim(), appId: appId.trim(), secret: secret.trim() };
}
