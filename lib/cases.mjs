export const columns = [
  "No",
  "Screen",
  "Function/Scenario",
  "TestCase",
  "TestType",
  "Precondition",
  "Steps",
  "Test Data",
  "Expect",
  "Actual",
  "Status",
  "Severity",
  "BugId",
  "Note",
  "Task",
  "QC",
  "Auto?",
];
export const meanings = [
  "Số thứ tự",
  "Module / màn hình",
  "Chức năng / kịch bản",
  "Tiêu đề / mục đích",
  "Loại kiểm thử",
  "Tiền điều kiện",
  "Các bước thực hiện",
  "Dữ liệu kiểm thử",
  "Kết quả mong đợi",
  "Kết quả thực tế / lỗi",
  "Kết quả chạy",
  "Mức độ ưu tiên",
  "Mã lỗi",
  "Ghi chú",
  "Mã yêu cầu",
  "Người kiểm thử",
  "Tự động hóa",
];
export const statuses = ["ToDo", "Passed", "Failed", "Closed"];
export const groups = ["Luồng đúng", "Luồng lỗi", "Giá trị biên"];
export const example = {
  screen: "Tạo phiếu chiết khấu",
  task: "ERP-128",
  qc: "",
  spec: "Mã khách hàng là trường bắt buộc.\nTỷ lệ chiết khấu nhận số nguyên từ 1 đến 30%.\nSau khi lưu thành công, phiếu có trạng thái “Nháp”.",
  groups: [...groups],
  mode: "rules",
};
export function emptyRow() {
  return Object.fromEntries(
    columns.map((key) => [key, key === "Status" ? "ToDo" : ""]),
  );
}
export function makeRow(form, fields) {
  return {
    ...emptyRow(),
    Screen: form.screen.trim(),
    Task: form.task.trim(),
    QC: form.qc.trim(),
    ...fields,
  };
}
const normalize = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
function splitRules(spec) {
  return [
    ...new Set(
      spec
        .split(/\r?\n|[;；]|(?<=[.!?])\s+(?=[A-ZÀ-Ỹ])/u)
        .map((s) =>
          s
            .trim()
            .replace(/^([-•*]\s+|\d+[.)]\s+)/, "")
            .trim()
            .replace(/[.;]$/, ""),
        )
        .filter(Boolean),
    ),
  ];
}
function subject(rule) {
  return (
    rule
      .replace(/^(?:trường|ô nhập)\s+/i, "")
      .replace(
        /\s+(?:là trường|là thông tin|bắt buộc|nhận|chấp nhận|cho phép|phải|có giá trị|từ|trong khoảng).*$/iu,
        "",
      )
      .trim()
      .replace(/[:：]$/, "") || rule
  );
}
export function generateDraft(form) {
  const result = [];
  const rules = splitRules(form.spec);
  if (rules.length > 50)
    throw Error("Chia yêu cầu thành từng bộ có tối đa 50 quy tắc.");
  for (const rule of rules) {
    const text = normalize(rule);
    const field = subject(rule);
    const add = (group, title, action, data, expect, note = "") => {
      if (!form.groups.includes(group)) return;
      result.push(
        makeRow(form, {
          "Function/Scenario": rule,
          TestCase: title,
          TestType: group,
          Precondition:
            "Mở màn hình " +
            form.screen.trim() +
            " với tài khoản kiểm thử phù hợp.",
          Steps: [
            "Chuẩn bị các dữ liệu còn lại theo điều kiện hợp lệ.",
            action,
            "Đối chiếu kết quả hiển thị với yêu cầu.",
          ]
            .map((s, i) => i + 1 + ". " + s)
            .join("\n"),
          "Test Data": data,
          Expect: expect,
          Note: note,
        }),
      );
    };
    const range = text.match(
      /(?:tu|trong khoang|trong doan)\s+(-?\d+(?:[.,]\d+)?)\s*(%?)\s*(?:den|toi|[-–])\s*(-?\d+(?:[.,]\d+)?)\s*(%?)/,
    );
    const required =
      text.includes("bat buoc") && !text.includes("khong bat buoc");
    if (range) {
      const lo = Number(range[1].replace(",", ".")),
        hi = Number(range[3].replace(",", "."));
      const pct = range[2] || range[4] ? "%" : "";
      const intOnly = /so nguyen/.test(text);
      const dp = Math.max(
        ...[range[1], range[3]].map((x) => x.split(/[.,]/)[1]?.length || 0),
      );
      const unit = intOnly ? 1 : 10 ** -Math.max(dp, 2);
      const fmt = (n) =>
        Number(n.toFixed(Math.max(dp, 2))).toLocaleString("vi-VN", {
          useGrouping: false,
          maximumFractionDigits: 12,
        }) + pct;
      if (hi < lo)
        throw Error(
          "Giới hạn trên nhỏ hơn giới hạn dưới trong yêu cầu “" + rule + "”.",
        );
      const probe = (g, n, allowed, why) => {
        const val = fmt(n);
        add(
          g,
          "Kiểm tra " + field + " " + why + " (" + val + ")",
          "Nhập " + val + " vào trường " + field + " rồi xác nhận.",
          field + " = " + val,
          allowed
            ? "Hệ thống chấp nhận giá trị " + val + " và cho phép tiếp tục."
            : "Hệ thống từ chối giá trị " +
                val +
                " và không ghi nhận dữ liệu ngoài khoảng " +
                fmt(lo) +
                " – " +
                fmt(hi) +
                ".",
          !allowed && !intOnly
            ? "Giá trị thử nằm ngoài khoảng quy định. Kiểm tra độ chính xác thập phân theo đặc tả."
            : "",
        );
      };
      probe(
        groups[0],
        intOnly ? Math.floor((lo + hi) / 2) : (lo + hi) / 2,
        true,
        "trong khoảng cho phép",
      );
      probe(groups[2], lo, true, "tại giới hạn dưới");
      if (hi !== lo) probe(groups[2], hi, true, "tại giới hạn trên");
      probe(groups[1], lo - unit, false, "nhỏ hơn giới hạn dưới");
      probe(groups[1], hi + unit, false, "lớn hơn giới hạn trên");
      if (intOnly && hi - lo >= 1)
        add(
          groups[1],
          "Từ chối số thập phân tại trường " + field,
          "Nhập số thập phân rồi xác nhận.",
          field + " = " + fmt(lo + 0.5),
          "Hệ thống từ chối số thập phân vì trường chỉ nhận số nguyên.",
        );
    }
    if (required) {
      add(
        groups[0],
        "Chấp nhận " + field + " hợp lệ",
        "Điền " + field + " hợp lệ rồi xác nhận.",
        field + " hợp lệ theo dữ liệu UAT.",
        "Hệ thống chấp nhận " + field + " và cho phép tiếp tục.",
      );
      add(
        groups[1],
        "Kiểm tra khi bỏ trống " + field,
        "Để trống " + field + " rồi xác nhận.",
        field + " = (trống)",
        "Hệ thống yêu cầu bổ sung " + field + " và dừng thao tác xác nhận.",
      );
    }
    if (!range && !required) {
      const negative =
        /(khong duoc|tu choi|khong cho|bao loi|chan |hien thi loi)/.test(text);
      const cond = rule.match(/^(?:khi|nếu)\s+(.+?)[,，]\s*(.+)$/iu);
      const act = cond
        ? "Tạo điều kiện “" + cond[1] + "” rồi thực hiện thao tác."
        : "Thực hiện thao tác được mô tả trong yêu cầu “" + rule + "”.";
      add(
        negative ? groups[1] : groups[0],
        (negative
          ? "Xác minh hệ thống xử lý điều kiện lỗi"
          : "Xác minh yêu cầu") +
          " – " +
          rule,
        act,
        cond ? cond[1] : "Dữ liệu đáp ứng điều kiện trong yêu cầu.",
        cond ? cond[2] : rule + ".",
      );
    }
  }
  if (!result.length)
    throw Error(
      "Yêu cầu chưa có quy tắc phù hợp với phạm vi đã chọn. Bổ sung điều kiện lỗi, giới hạn hoặc chọn Luồng đúng.",
    );
  return result.map((r, i) => ({ ...r, No: i + 1 }));
}
export function valuesOf(rows) {
  return rows.map((r, i) =>
    columns.map((c, j) => (j === 0 ? i + 1 : String(r[c] ?? ""))),
  );
}
export function validateForm(form) {
  if (
    !form ||
    typeof form !== "object" ||
    ["screen", "spec", "task", "qc"].some((k) => typeof form[k] !== "string")
  )
    throw Error("Thông tin yêu cầu không hợp lệ.");
  if (!form.screen.trim() || form.screen.length > 120)
    throw Error("Nhập tên màn hình từ 1 đến 120 ký tự.");
  if (form.spec.trim().length < 8 || form.spec.length > 10000)
    throw Error("Mô tả yêu cầu từ 8 đến 10.000 ký tự.");
  if (form.task.length > 100 || form.qc.length > 100)
    throw Error("Mã yêu cầu và tên người test tối đa 100 ký tự.");
  if (
    !Array.isArray(form.groups) ||
    !form.groups.length ||
    form.groups.some((g) => !groups.includes(g))
  )
    throw Error("Chọn ít nhất một phạm vi kiểm thử hợp lệ.");
}
