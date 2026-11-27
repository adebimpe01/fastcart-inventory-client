export const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
