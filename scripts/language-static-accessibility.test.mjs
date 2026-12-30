import { expect,test } from "bun:test";
import { readFileSync } from "node:fs";
const root=new URL("../Apps/English/English-Automaticity/apps/web/public/replacements/en/",import.meta.url);
const daily=readFileSync(new URL("daily.html",root),"utf8"),grammar=readFileSync(new URL("grammar.html",root),"utf8");
// Buttons in diesen eigenstaendigen Seiten loesen keine Formular-Submits aus.
for(const [name,html] of [["daily",daily],["grammar",grammar]]) test(`${name}: all buttons have explicit type`,()=>{
 const buttons=[...html.matchAll(/<button\b[^>]*>/giu)];expect(buttons.length).toBeGreaterThan(15);
 for(const [button] of buttons)expect(button).toMatch(/\btype\s*=\s*["'](?:button|submit|reset)["']/iu);
});
test("daily help leads to the real user guide instead of a placeholder",()=>{
 expect(/<a\s+href="\/support\?lang=en#user-guide"\s*>How it works[^<]*<\/a\s*>/u.test(daily)).toBe(true);
 expect(daily).not.toContain('data-action="Showing how the plan works"');
});
test("grammar decorative icons and controls have appropriate semantics",()=>{
 expect(/<section class="header-actions" aria-label="Application controls"/u.test(grammar)).toBe(true);
 const icons=[...grammar.matchAll(/<svg\b[^>]*>/giu)];expect(icons.length).toBeGreaterThan(10);
 for(const [icon] of icons)expect(icon).toContain('aria-hidden="true"');
});
