import type { ServiceBlock } from "@/lib/v52/pages/services";

export function ServiceTable({ headers, rows }: Extract<ServiceBlock, { type: "table" }>) {
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j} data-label={headers[j]}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
