import { Gloss } from "@/components/learn/GlossaryText";
import { German } from "@/components/learn/German";
import type { WidgetProps } from "../explore-widgets";

/** A plain grid. Columns listed in deColumns are German and get lang="de"; long German words hyphenate so the table fits a phone. */
export function TableWidget({ body }: WidgetProps<"table">) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            {body.columns.map((column, index) => (
              <th key={`${index}-${column}`} scope="col" className="px-3 py-3 text-label uppercase text-ink-2 sm:px-4">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.rows.map((row, r) => (
            <tr key={r} className="border-b border-line last:border-b-0">
              {row.map((cell, c) => (
                <td key={c} className="px-3 py-3 align-top sm:px-4">
                  {body.deColumns.includes(c) ? <German className="hyphens-auto text-german" tappable>{cell}</German> : <Gloss id={`cell:${r}:${c}`} text={cell} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
