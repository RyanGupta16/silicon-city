"use client";

import { useState } from "react";
import { Verdict } from "./ui";

type Entry = { field: string; before: string; after: string };
const FIELDS = {
  Seriousness: ["Non-serious", "Serious"],
  Outcome: ["Recovering", "Recovered", "Not recovered"],
  Reaction: ["Dizziness", "Vertigo", "Syncope"],
};
type Field = keyof typeof FIELDS;

// The rule in miniature: whatever you do to the case, the log records it, and nothing removes a line from the log.
export default function AuditLab() {
  const [record, setRecord] = useState<Record<Field, string>>({ Seriousness: "Non-serious", Outcome: "Recovering", Reaction: "Dizziness" });
  const [status, setStatus] = useState("Draft");
  const [log, setLog] = useState<Entry[]>([]);
  const [note, setNote] = useState("Change a field and watch the log.");

  const write = (field: string, before: string, after: string) => setLog((l) => [...l, { field, before, after }]);
  const change = (f: Field, v: string) => {
    write(f, record[f], v);
    setRecord({ ...record, [f]: v });
    if (status === "Approved") {
      write("Status", "Approved", "Draft");
      setStatus("Draft");
      setNote("An approved case was edited, so it went back to draft.");
    } else setNote("Recorded, with the value before and after.");
  };
  const move = (to: string, message: string) => {
    write("Status", status, to);
    setStatus(to);
    setNote(message);
  };
  const deleted = status === "Deleted";

  return (
    <div>
      <div className="grid gap-8 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold">
            The case <span className="font-normal text-accent">{status}</span>
          </h3>
          <div className="mt-3 space-y-3">
            {(Object.keys(FIELDS) as Field[]).map((f) => (
              <label key={f} className="flex items-center justify-between gap-4 text-sm">
                {f}
                <select
                  value={record[f]}
                  disabled={deleted}
                  onChange={(e) => change(f, e.target.value)}
                  className="min-h-11 w-40 cursor-pointer border border-ink/25 bg-paper px-3 disabled:opacity-50"
                >
                  {FIELDS[f].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {deleted ? (
              <button type="button" className="btn btn-line" onClick={() => move("Draft", "Restored. Nothing was ever really gone.")}>
                Restore case
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={status === "Approved"}
                  className="btn btn-solid disabled:cursor-default disabled:opacity-40"
                  onClick={() => move("Approved", "Signed and approved by a person. The signature is in the log.")}
                >
                  Sign and approve
                </button>
                <button type="button" className="btn btn-line" onClick={() => move("Deleted", "Hidden, not erased: the row and its history stay in the database.")}>
                  Delete case
                </button>
              </>
            )}
          </div>
        </div>
        <div>
          <h3 className="flex items-baseline justify-between font-semibold">
            Audit log <span className="tabular-nums text-xs font-normal text-muted">{log.length}</span>
          </h3>
          <ol className="mt-3 h-52 space-y-2 overflow-y-auto border border-ink/15 p-3 tabular-nums text-[11px] leading-relaxed" data-lenis-prevent tabIndex={0} aria-label="Audit log">
            {log.length === 0 && <li className="text-muted">Empty</li>}
            {log
              .map((e, i) => (
                <li key={i} className="border-l-2 border-accent pl-2">
                  {i + 1}. {e.field}
                  <br />
                  <span className="text-muted">{e.before}</span> to {e.after}
                </li>
              ))
              .reverse()}
          </ol>
          <button type="button" className="btn btn-line mt-3 w-full justify-center" onClick={() => setNote("Refused. The log only accepts new lines, whoever is asking.")}>
            Erase the log
          </button>
        </div>
      </div>
      <Verdict>{note}</Verdict>
    </div>
  );
}
