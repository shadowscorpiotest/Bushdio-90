const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak } = require("docx");
const N = require("./notes.js");
const F = "B Nazanin";
const run = (t, o = {}) => new TextRun({ text: t, rightToLeft: true, font: { ascii: F, cs: F, hAnsi: F }, size: o.size || 28, sizeComplexScript: o.size || 28, bold: o.bold, boldComplexScript: o.bold, color: o.color });
const para = (runs, o = {}) => new Paragraph({ bidirectional: true, alignment: o.align || AlignmentType.JUSTIFIED, spacing: { after: o.after ?? 160, line: o.line || 360 }, children: runs, pageBreakBefore: o.pb });
const cell = (t, o = {}) => new TableCell({ width: { size: o.w, type: WidthType.DXA }, shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
  margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [para([run(t, { bold: o.bold, size: 22, color: o.color })], { align: AlignmentType.RIGHT, after: 0, line: 280 })] });
const kids = [];
kids.push(para([run("متن سخنرانی ارائه", { size: 40, bold: true, color: "B0001F" })], { align: AlignmentType.CENTER, after: 120 }));
kids.push(para([run("چگونه شرکت‌های چینی بازارهای جهانی را تصاحب می‌کنند؟ بررسی استراتژی بین‌المللی BYD", { size: 28, bold: true })], { align: AlignmentType.CENTER, after: 80 }));
kids.push(para([run("درس بازاریابی بین‌الملل  |  ارائه‌دهنده: [نام و نام خانوادگی]  |  استاد: [نام استاد]", { size: 22, color: "555555" })], { align: AlignmentType.CENTER, after: 320 }));
kids.push(para([run("برنامه زمانی (مجموع حدود ۳۰ دقیقه)", { size: 28, bold: true, color: "007A6A" })], { align: AlignmentType.RIGHT }));
const widths = [900, 6400, 1700];
const rows = [new TableRow({ tableHeader: true, children: [cell("اسلاید", { w: widths[0], bold: true, fill: "B0001F", color: "FFFFFF" }), cell("عنوان", { w: widths[1], bold: true, fill: "B0001F", color: "FFFFFF" }), cell("زمان", { w: widths[2], bold: true, fill: "B0001F", color: "FFFFFF" })] })];
const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
N.forEach((n, i) => rows.push(new TableRow({ children: [cell(fa(i + 1), { w: widths[0], fill: i % 2 ? "F3F5F8" : undefined }), cell(n.title, { w: widths[1], fill: i % 2 ? "F3F5F8" : undefined }), cell(n.time, { w: widths[2], fill: i % 2 ? "F3F5F8" : undefined })] })));
kids.push(new Table({ visuallyRightToLeft: true, width: { size: 9000, type: WidthType.DXA }, columnWidths: widths, rows }));
kids.push(para([run("نکته: انیمیشن‌های هر اسلاید به‌صورت خودکار پس از ورود به اسلاید اجرا می‌شوند؛ کافی است برای رفتن به اسلاید بعد کلیک کنید. همین متن در بخش Notes هر اسلاید پاورپوینت هم قرار داده شده تا در حالت Presenter View ببینید.", { size: 22, color: "555555" })], { after: 200 }));
N.forEach((n, i) => {
  kids.push(para([run(`اسلاید ${fa(i + 1)}: ${n.title}`, { size: 30, bold: true, color: "B0001F" })], { align: AlignmentType.RIGHT, after: 60, pb: i % 1 === 0 && i > -1 ? i === 0 : false }));
  kids.push(para([run(`⏱ زمان پیشنهادی: ${n.time}`, { size: 22, bold: true, color: "007A6A" })], { align: AlignmentType.RIGHT, after: 160 }));
  n.text.forEach((t) => kids.push(para([run(t)])));
  kids.push(para([run("", {})], { after: 200 }));
});
const doc = new Document({ styles: { default: { document: { run: { font: F, size: 28 } } } },
  sections: [{ properties: { page: { margin: { top: 1200, bottom: 1200, left: 1300, right: 1300 } } }, children: kids }] });
Packer.toBuffer(doc).then((b) => { fs.writeFileSync("BYD_Presentation_Script.docx", b); console.log("ok"); });
