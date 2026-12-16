import { Gloss } from "@/components/learn/GlossaryText";
import { German } from "@/components/learn/German";
import type { WidgetProps } from "../explore-widgets";

/**
 * A plain grid. Columns listed in deColumns are German and get lang="de"; long German words hyphenate so the table fits a phone.
 * A wide table (five slot columns) still scrolls sideways on a phone, so the scroll area is focusable for keyboard users.
 */
export function TableWidget({ body }: WidgetProps<"table">) {
  return (
    <div
      role="region"
      aria-label="Table"
      // A scroll area must be reachable by keyboard (axe scrollable-region-focusable); the same pattern as SpendCard.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-line bg-surface focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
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
