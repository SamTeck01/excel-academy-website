import type { ReactNode } from "react";

const bold = (s: string): ReactNode[] => s.split(/\*\*(.+?)\*\*/g).map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t));
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** The AI tutor's answer: paragraphs, bold, lists and tables, nothing else. */
export function AnswerText({ text }: { text: string }) {
  const lines = text.split("\n"), out: ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const take = (re: RegExp) => {
      const got: string[] = [];
      while (i < lines.length && re.test(lines[i])) got.push(lines[i++]);
      return got;
    };
    if (!lines[i].trim()) i++;
    else if (/^\s*\|/.test(lines[i])) {
      const [head, ...rows] = take(/^\s*\|/).filter((l) => !/^[\s|:-]+$/.test(l)).map(cells);
      out.push(
        <div className="ans-table" key={i} tabIndex={0} role="region" aria-label="Table">
          <table>
            <thead><tr>{(head || []).map((c, j) => <th key={j}>{bold(c)}</th>)}</tr></thead>
            <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{bold(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^\s*\d+[.)]\s/.test(lines[i])) {
      const start = parseInt(lines[i].trim(), 10);
      out.push(<ol key={`o${i}`} start={start}>{take(/^\s*\d+[.)]\s/).map((l, j) => <li key={j}>{bold(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>)}</ol>);
    } else if (/^\s*[-*•]\s/.test(lines[i])) {
      out.push(<ul key={`u${i}`}>{take(/^\s*[-*•]\s/).map((l, j) => <li key={j}>{bold(l.replace(/^\s*[-*•]\s+/, ""))}</li>)}</ul>);
    } else out.push(<p key={i}>{bold(lines[i++].replace(/^#+\s*/, ""))}</p>);
  }
  return <div className="ans">{out}</div>;
}
