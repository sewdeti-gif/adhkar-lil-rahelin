import { describe, expect, it } from "vitest";
import { ADHKAR } from "../data/adhkar";
import { countReading, freshProgress, nextReading, restoreProgress } from "../lib/reading-progress";

describe("أعداد الورد", () => {
  it.each([[0, 11], [1, 10], [2, 10], [3, 10], [4, 3]])("يلتزم الذكر %i بالعدد %i", (index, expected) => {
    expect(ADHKAR[index]?.count).toBe(expected);
  });
  it("ينتقل بعد قراءة الإخلاص إحدى عشرة مرة فقط", () => {
    let progress = nextReading(freshProgress());
    for (let i = 0; i < 10; i++) progress = countReading(progress);
    expect(progress.step).toBe(0);
    progress = countReading(progress);
    expect(progress.counts[0]).toBe(11);
    expect(progress.step).toBe(1);
  });
  it("لا يسمح بزيادة عدد ذكر مكتمل عند الرجوع إليه", () => {
    const progress = { counts: [11, 0, 0, 0, 0], step: 0 };
    expect(countReading(progress)).toEqual(progress);
  });
  it("ينتقل بعد إتمام صلاة الفاتح عشر مرات", () => {
    let progress = { counts: [11, 10, 0, 0, 0], step: 2 };
    for (let i = 0; i < 9; i++) progress = countReading(progress);
    expect(progress.step).toBe(2);
    progress = countReading(progress);
    expect(progress.counts[2]).toBe(10);
    expect(progress.step).toBe(3);
  });
  it("لا يسمح بتجاوز ذكر غير مكتمل", () => {
    const progress = nextReading(freshProgress());
    expect(nextReading(progress)).toEqual(progress);
  });
  it("يعرض الدعاء بعد إتمام الصلاة على النبي ثلاث مرات", () => {
    let progress = { counts: [11, 10, 10, 10, 0], step: 4 };
    for (let i = 0; i < 3; i++) progress = countReading(progress);
    expect(progress.step).toBe(5);
    expect(progress.counts).toEqual([11, 10, 10, 10, 3]);
  });
  it("يستعيد تقدم القراءة دون تصفير", () => {
    expect(restoreProgress(JSON.stringify({ counts: [11, 4, 0, 0, 0], step: 1 }))).toEqual({ counts: [11, 4, 0, 0, 0], step: 1 });
  });
  it("يصفر جميع العدادات ويعيد الاستفتاح", () => {
    expect(freshProgress()).toEqual({ counts: [0, 0, 0, 0, 0], step: -1 });
  });
});