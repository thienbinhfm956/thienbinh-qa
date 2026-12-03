import { zipSync, strToU8 } from "fflate";
import { columns, valuesOf } from "./cases.mjs";
const clean = (s) =>
  String(s ?? "").replace(
    /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,
    "",
  );
const xml = (s) =>
  clean(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const letter = (i) => String.fromCharCode(65 + i);
export function makeWorkbook(suite) {
  const name =
    clean(suite.name)
      .replace(/[\\/:?*[\]]/g, " ")
      .replace(/^'+|'+$/g, "")
      .trim()
      .slice(0, 31) || "Testcase";
  const matrix = [
    [suite.name],
    ["Task", suite.task || ""],
    ["QC", suite.qc || ""],
    [],
    [],
    columns,
    ...valuesOf(suite.rows),
  ];
  const rows = matrix
    .map((cells, i) => {
      const height =
        i === 0
          ? 34
          : i === 5
            ? 28
            : i < 6
              ? 19
              : Math.min(
                  360,
                  Math.max(
                    75,
                    Math.max(
                      ...cells.map((c, j) =>
                        String(c)
                          .split("\n")
                          .reduce(
                            (n, line) =>
                              n +
                              Math.max(
                                1,
                                Math.ceil(
                                  line.length /
                                    ([
                                      7, 24, 48, 54, 20, 42, 65, 36, 56, 40, 14,
                                      14, 14, 40, 18, 22, 12,
                                    ][j] || 30),
                                ),
                              ),
                            0,
                          ),
                      ),
                    ) *
                      16 +
                      14,
                  ),
                );
      return (
        '<row r="' +
        (i + 1) +
        '" ht="' +
        height +
        '" customHeight="1">' +
        cells
          .map((c, j) => {
            const ref = letter(j) + (i + 1),
              style = i === 0 ? 4 : i === 5 ? 1 : i % 2 === 0 ? 2 : 3;
            return typeof c === "number"
              ? '<c r="' + ref + '" s="' + style + '"><v>' + c + "</v></c>"
              : '<c r="' +
                  ref +
                  '" s="' +
                  style +
                  '" t="inlineStr"><is><t xml:space="preserve">' +
                  xml(c) +
                  "</t></is></c>";
          })
          .join("") +
        "</row>"
      );
    })
    .join("");
  const widths = [
    7, 24, 48, 54, 20, 42, 65, 36, 56, 40, 14, 14, 14, 40, 18, 22, 12,
  ];
  const styles =
    '<styleSheet xmlns="' +
    ns +
    '"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF116651"/><sz val="17"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF116651"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F7F5"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">' +
    [
      [0, 0],
      [1, 2],
      [0, 0],
      [0, 3],
      [2, 0],
    ]
      .map(
        ([font, fill]) =>
          '<xf numFmtId="0" fontId="' +
          font +
          '" fillId="' +
          fill +
          '" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>',
      )
      .join("") +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const files = {
    "[Content_Types].xml":
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    "_rels/.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
      rel +
      '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml":
      '<workbook xmlns="' +
      ns +
      '" xmlns:r="' +
      rel +
      '"><sheets><sheet name="' +
      xml(name) +
      '" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
      rel +
      '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' +
      rel +
      '/styles" Target="styles.xml"/></Relationships>',
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml":
      '<worksheet xmlns="' +
      ns +
      '"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="6" topLeftCell="B7" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>' +
      widths
        .map(
          (w, i) =>
            '<col min="' +
            (i + 1) +
            '" max="' +
            (i + 1) +
            '" width="' +
            w +
            '" customWidth="1"/>',
        )
        .join("") +
      "</cols><sheetData>" +
      rows +
      '</sheetData><autoFilter ref="A6:Q' +
      matrix.length +
      '"/><mergeCells count="1"><mergeCell ref="A1:Q1"/></mergeCells><dataValidations count="1"><dataValidation type="list" allowBlank="1" sqref="K7:K1048576"><formula1>"ToDo,Passed,Failed,Closed"</formula1></dataValidation></dataValidations></worksheet>',
  };
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([p, s]) => [p, strToU8(header + s)]),
    ),
  );
}
