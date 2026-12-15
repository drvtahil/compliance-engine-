import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { SectionCard } from "./RulesTab";
import Pagination, { usePagination } from "../../shared/Pagination";
import ClampedText from "../../shared/ClampedText";

// Response sort order: unanswered first, then No, NA, Yes.
const RESPONSE_RANK = { No: 1, NA: 2, Yes: 3 };
const LAST = "\uffff"; // blank values sort to the end (A -> Z)

const SORT_KEYS = {
  no: (q) => q._no,
  question: (q) => (q.question || "").toLowerCase(),
  department: (q) => (q.industries?.[0] || LAST).toLowerCase(),
  process: (q) => (q.industry_process || LAST).toLowerCase(),
  assignee: (q) => (q.assigned_user?.name || LAST).toLowerCase(),
  response: (q) => RESPONSE_RANK[q.response] || 0,
};

function SortTh({ label, field, sort, onSort, className = "p-3" }) {
  const active = sort.field === field;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={`${className} cursor-pointer select-none hover:text-slate-900`} onClick={() => onSort(field)}>
      <div className="flex items-center gap-1">{label} <Icon className={`w-3 h-3 ${active ? "text-[#ff5a36]" : "text-slate-400"}`} /></div>
    </th>
  );
}

const OPTIONS = ["Yes", "No", "NA"];

const OPTION_STYLES = {
  Yes: { active: "bg-emerald-600 text-white border-emerald-600", idle: "bg-white text-slate-600 border-slate-300 hover:bg-emerald-50" },
  No: { active: "bg-red-600 text-white border-red-600", idle: "bg-white text-slate-600 border-slate-300 hover:bg-red-50" },
  NA: { active: "bg-slate-500 text-white border-slate-500", idle: "bg-white text-slate-600 border-slate-300 hover:bg-slate-100" },
};

function ResponseSelector({ value, disabled, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {OPTIONS.map((opt) => {
        const active = value === opt;
        const style = active ? OPTION_STYLES[opt].active : OPTION_STYLES[opt].idle;
        return (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => onChange(active ? null : opt)}
            title={active ? "Click again to clear" : `Set response to ${opt}`}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-bold transition disabled:opacity-50 disabled:cursor-not-allowed ${style}`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export default function ReadinessTable({ questions, locked, showAssignee, onSetResponse, departmentLabel = "Department", processLabel = "Process" }) {
  const [openRule, setOpenRule] = useState({});
  const colCount = showAssignee ? 6 : 5;
  // Sorting covers the whole list (before paging) and stays as set when the Act changes.
  const [sort, setSort] = useState({ field: "no", dir: "asc" });
  const handleSort = (field) => setSort((s) => (s.field === field ? { field, dir: s.dir === "asc" ? "desc" : "asc" } : { field, dir: "asc" }));
  const sorted = useMemo(() => {
    const numbered = questions.map((q, i) => ({ ...q, _no: i }));
    const key = SORT_KEYS[sort.field];
    numbered.sort((a, b) => {
      const x = key(a), y = key(b);
      const cmp = x < y ? -1 : x > y ? 1 : a._no - b._no;
      return sort.dir === "asc" ? cmp : -cmp || 0;
    });
    return numbered;
  }, [questions, sort]);
  const pager = usePagination(sorted);

  if (questions.length === 0) {
    return (
      <div className="p-12 text-center text-slate-400 italic bg-white rounded-xl border border-slate-200">
        No questions to show.
      </div>
    );
  }

  return (
    <div className="space-y-3">
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <SortTh label="#" field="no" sort={sort} onSort={handleSort} className="p-3 w-8" />
              <SortTh label="Question" field="question" sort={sort} onSort={handleSort} />
              <SortTh label={departmentLabel} field="department" sort={sort} onSort={handleSort} />
              <SortTh label={processLabel} field="process" sort={sort} onSort={handleSort} />
              {showAssignee && <SortTh label="Assigned To" field="assignee" sort={sort} onSort={handleSort} />}
              <SortTh label="Response" field="response" sort={sort} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {pager.pageItems.map((q, idx) => (
              <React.Fragment key={q.assessment_id}>
              <tr className="hover:bg-slate-50/80 align-top">
                <td className="p-3 text-slate-400 font-bold">{pager.offset + idx + 1}</td>
                <td className="p-3 text-slate-700 max-w-md">
                  <ClampedText
                    text={q.question}
                    actions={(
                      <button
                        type="button"
                        onClick={() => setOpenRule((o) => ({ ...o, [q.assessment_id]: !o[q.assessment_id] }))}
                        className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#0b3f3c] hover:text-[#ff5a36]"
                      >
                        {openRule[q.assessment_id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        {openRule[q.assessment_id] ? "Hide Rule" : "View Rule"}
                      </button>
                    )}
                  >
                    <div className="text-[10px] text-slate-400 mt-0.5">{q.chapter_title} &middot; Rule {q.rule_order}</div>
                  </ClampedText>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1 max-w-[160px]">
                    {q.industries.length > 0 ? (
                      q.industries.map((ind, i) => (
                        <span key={i} className="bg-[#fff1ec] text-[#c8431f] border border-[#ffc7ae] text-[10px] font-bold px-1.5 py-0.5 rounded">
                          {ind}
                        </span>
                      ))
                    ) : (
                      <span className="italic text-slate-400 text-[10px]">Unset</span>
                    )}
                  </div>
                </td>
                <td className="p-3">
                  {q.industry_process ? (
                    <span className="bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      {q.industry_process}
                    </span>
                  ) : (
                    <span className="italic text-slate-400 text-[10px]">Unset</span>
                  )}
                </td>
                {showAssignee && (
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-[#ffe4da] text-[#c8431f] flex items-center justify-center text-[9px] font-bold">
                        {q.assigned_user.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-semibold text-slate-700">{q.assigned_user.name}</span>
                    </div>
                  </td>
                )}
                <td className="p-3">
                  <ResponseSelector
                    value={q.response}
                    disabled={locked}
                    onChange={(val) => onSetResponse(q.assessment_id, val)}
                  />
                </td>
              </tr>
              {openRule[q.assessment_id] && (
                <tr className="bg-slate-50/60">
                  <td />
                  <td colSpan={colCount - 1} className="p-3 pt-0">
                    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                      <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#0b3f3c]">
                        {q.chapter_title} &middot; Rule {q.rule_order}
                      </div>
                      <p className="text-[12px] leading-relaxed text-slate-700 whitespace-pre-line">{q.rule_narrative}</p>
                      {q.section && <SectionCard section={q.section} chapterActCode={q.act_code} />}
                    </div>
                  </td>
                </tr>
              )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    <Pagination pager={pager} noun="question" />
    </div>
  );
}
