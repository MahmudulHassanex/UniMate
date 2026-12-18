import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUp, Loader2, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import { useTracker } from "@/hooks/useTracker";
import { askAssistant } from "@/lib/server-fns";
import { WEEKDAYS, addDays, toISODate } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/more/ask-ai")({ component: AskAiPage });

const CHIPS = ["Which subjects are at risk?", "Can I skip tomorrow?", "Weekly summary"];

function AskAiPage() {
  const { subjects, slots, records, stats } = useTracker();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const scrollRef = useRef(null);

  const contextJson = useMemo(() => {
    const today = new Date();
    const cutoff = toISODate(addDays(today, -14));
    const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s]));
    const data = {
      today: toISODate(today),
      overallSoFar: {
        attended: stats.overall.attended,
        conducted: stats.overall.conducted,
        percentage: Number(stats.overall.percentage.toFixed(1)),
      },
      note: "percentage is attended/totalLectures for the whole semester. soFarPercentage is attended/conducted so far and must not be used for any status. Status is one of secured, safe, caution, danger, unknown.",
      subjects: subjects
        .filter((s) => s.active !== false)
        .map((s) => {
          const st = stats.bySubject[s.id] || {};
          return {
            name: s.name,
            code: s.shortCode || "",
            totalLectures: st.totalLectures ?? 0,
            attended: st.attended ?? 0,
            remaining: st.remaining ?? 0,
            percentage: st.percentage === null || st.percentage === undefined ? null : Number(st.percentage.toFixed(1)),
            requirement: st.requirement ?? 75,
            requiredTotal: st.requiredTotal ?? 0,
            mustAttendMore: st.mustAttendMore ?? 0,
            canStillMiss: st.canStillMiss ?? 0,
            maxPossiblePercentage:
              st.maxPossiblePercentage === null || st.maxPossiblePercentage === undefined
                ? null
                : Number(st.maxPossiblePercentage.toFixed(1)),
            soFarPercentage: Number((st.soFarPercentage ?? 0).toFixed(1)),
            status: st.status || "unknown",
            note: st.note || "",
          };
        }),
      weeklyRoutine: slots.map((slot) => ({
        subject: subjectById[slot.subject]?.name || "Subject",
        day: WEEKDAYS[Number(slot.dayOfWeek)],
        start: slot.startTime,
        end: slot.endTime,
        room: slot.room || "",
      })),
      recentAbsences: records
        .filter((r) => r.status === "absent" && r.date >= cutoff)
        .map((r) => ({ date: r.date, subject: subjectById[r.subject]?.name || "Subject" })),
    };
    return JSON.stringify(data);
  }, [subjects, slots, records, stats]);

  async function send(question) {
    const text = (question ?? input).trim();
    if (!text || busy) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const result = await askAssistant({
        data: { question: text, contextJson, localDate: toISODate(new Date()) },
      });
      if (result?.error === "limit") {
        setRemaining(0);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: "You've reached today's 30-question limit. Come back tomorrow." },
        ]);
      } else {
        if (typeof result?.remaining === "number") setRemaining(result.remaining);
        setMessages((prev) => [...prev, { role: "assistant", text: result?.answer || "I couldn't find an answer." }]);
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Something went wrong reaching the assistant. Please try again." },
      ]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      });
    }
  }

  return (
    <AppShell header={<PageHeader eyebrow="More" title="Ask AI" />}>
      <div className="flex min-h-[calc(100vh-210px)] flex-col">
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto pb-2">
          {messages.length === 0 ? (
            <div className="rounded-2xl bg-card p-4 shadow-card">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Sparkles size={18} />
              </div>
              <p className="mt-3 font-heading text-[15px] font-semibold text-foreground">
                Ask about your attendance
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                Answers come from your own subjects, routine and recent marks — never invented numbers.
              </p>
            </div>
          ) : null}

          {messages.map((message, index) => (
            <div
              key={index}
              className={
                "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed " +
                (message.role === "user"
                  ? "ml-auto bg-brand text-white"
                  : "bg-card text-foreground shadow-card")
              }
            >
              <p className="whitespace-pre-wrap break-words">{message.text}</p>
            </div>
          ))}

          {busy ? (
            <div className="flex items-center gap-2 rounded-2xl bg-card px-3.5 py-3 text-[12.5px] text-muted-foreground shadow-card">
              <Loader2 size={14} className="animate-spin text-brand" />
              Checking your attendance…
            </div>
          ) : null}
        </div>

        <div className="space-y-2 pt-3">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => send(chip)}
                disabled={busy}
                className="min-h-[40px] shrink-0 rounded-full border border-border bg-card px-3 text-[11.5px] font-medium text-muted-foreground active:bg-muted disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your attendance…"
              className="h-12 flex-1 rounded-xl border border-border bg-card px-3.5 text-[16px] text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send question"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-transform active:scale-95 disabled:opacity-40"
            >
              <ArrowUp size={19} />
            </button>
          </form>

          <p className="text-center text-[10.5px] text-muted-foreground">
            {remaining === null ? "Up to 30 questions a day" : `${remaining} questions left today`}
          </p>
        </div>
      </div>
    </AppShell>
  );
}