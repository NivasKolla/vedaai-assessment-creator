import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import type { GeneratedPaper, Question } from "@/types";

/* ── Styles ── */
const styles = StyleSheet.create({
  page: {
    fontFamily:  "Helvetica",
    fontSize:    10,
    padding:     40,
    color:       "#1a1a2e",
    lineHeight:  1.5,
  },
  // Header
  header: {
    backgroundColor: "#1e1b4b",
    padding:         16,
    marginBottom:    0,
    alignItems:      "center",
  },
  headerSchool: { color: "rgba(255,255,255,0.65)", fontSize: 8, letterSpacing: 1.5, marginBottom: 4 },
  headerTitle:  { color: "#ffffff", fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  headerSub:    { color: "rgba(255,255,255,0.8)", fontSize: 10 },

  // Meta strip
  metaStrip: {
    flexDirection:   "row",
    justifyContent:  "space-between",
    backgroundColor: "#312e81",
    padding:         "6 16",
    marginBottom:    12,
  },
  metaItem: { color: "rgba(255,255,255,0.75)", fontSize: 8 },
  metaVal:  { color: "#ffffff", fontFamily: "Helvetica-Bold" },

  // Student info
  stuRow: {
    flexDirection: "row",
    gap:           24,
    marginBottom:  12,
    borderBottom:  "1.5 solid #e5e3f5",
    paddingBottom: 10,
  },
  stuField:  { flex: 1 },
  stuLabel:  { fontSize: 7, color: "#737390", marginBottom: 4 },
  stuLine:   { borderBottom: "1 solid #aaa", paddingBottom: 8 },

  // Instructions
  instrBlock: { backgroundColor: "#f8f8ff", padding: "6 10", marginBottom: 10 },
  instrTitle: { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#35354a", marginBottom: 3, letterSpacing: 0.8, textTransform: "uppercase" },
  instrItem:  { fontSize: 8, color: "#35354a", marginBottom: 2 },

  // Section
  section:       { marginBottom: 14 },
  secHeaderRow:  { flexDirection: "row", alignItems: "center", marginBottom: 6, gap: 8 },
  secBadge:      { backgroundColor: "#1a1a2e", color: "#fff", fontSize: 8, fontFamily: "Helvetica-Bold", padding: "3 8", borderRadius: 3 },
  secInfo:       { flex: 1 },
  secType:       { fontSize: 9, fontFamily: "Helvetica-Bold", color: "#1a1a2e" },
  secInstr:      { fontSize: 8, color: "#737390", fontStyle: "italic" },
  secMarks:      { fontSize: 8, color: "#737390", textAlign: "right" },
  secMarksVal:   { fontSize: 11, fontFamily: "Helvetica-Bold", color: "#5b5bd6" },
  secDivider:    { borderBottom: "1 solid #ece9f8", marginBottom: 6 },

  // Question
  qRow:      { flexDirection: "row", marginBottom: 8, gap: 6 },
  qNo:       { fontSize: 9, fontFamily: "Helvetica-Bold", color: "#1a1a2e", width: 22 },
  qBody:     { flex: 1 },
  qText:     { fontSize: 9, color: "#1a1a2e", lineHeight: 1.55 },
  qMeta:     { alignItems: "flex-end", gap: 3 },
  qMarks:    { fontSize: 8, color: "#737390" },
  qMarksVal: { color: "#5b5bd6", fontFamily: "Helvetica-Bold" },

  // Options
  optionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 },
  optItem:    { fontSize: 8.5, color: "#35354a", width: "48%" },

  // Match
  matchRow:     { flexDirection: "row", gap: 16, marginTop: 4 },
  matchCol:     { flex: 1 },
  matchHdr:     { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#737390", letterSpacing: 0.8, marginBottom: 2 },
  matchItem:    { fontSize: 8.5, color: "#35354a", marginBottom: 2 },

  // Diff badges
  diffEasy:   { backgroundColor: "#d1fae5", color: "#059669", fontSize: 7, fontFamily: "Helvetica-Bold", padding: "1 5", borderRadius: 99 },
  diffMedium: { backgroundColor: "#fef3c7", color: "#b45309", fontSize: 7, fontFamily: "Helvetica-Bold", padding: "1 5", borderRadius: 99 },
  diffHard:   { backgroundColor: "#fee2e2", color: "#dc2626", fontSize: 7, fontFamily: "Helvetica-Bold", padding: "1 5", borderRadius: 99 },
});

/* ── Diff badge ── */
function PDFDiffBadge({ d }: { d: string }) {
  const map: Record<string, { style: object; label: string }> = {
    easy:   { style: styles.diffEasy,   label: "🟢 Easy"     },
    medium: { style: styles.diffMedium, label: "🟡 Moderate" },
    hard:   { style: styles.diffHard,   label: "🔴 Hard"     },
  };
  const cfg = map[d] ?? map.easy;
  return <Text style={cfg.style as object}>{cfg.label}</Text>;
}

/* ── Question ── */
function PDFQuestion({ q, no }: { q: Question; no: number }) {
  return (
    <View style={styles.qRow} wrap={false}>
      <Text style={styles.qNo}>Q{no}.</Text>
      <View style={styles.qBody}>
        <Text style={styles.qText}>{q.text}</Text>
        {q.options && q.options.length > 0 && (
          <View style={styles.optionsRow}>
            {q.options.map((o, i) => <Text key={i} style={styles.optItem}>{o}</Text>)}
          </View>
        )}
        {q.matchPairs && q.matchPairs.length > 0 && (
          <View style={styles.matchRow}>
            <View style={styles.matchCol}>
              <Text style={styles.matchHdr}>Column A</Text>
              {q.matchPairs.map((p, i) => <Text key={i} style={styles.matchItem}>({i+1}) {p.left}</Text>)}
            </View>
            <View style={styles.matchCol}>
              <Text style={styles.matchHdr}>Column B</Text>
              {q.matchPairs.map((p, i) => <Text key={i} style={styles.matchItem}>({String.fromCharCode(97+i)}) {p.right}</Text>)}
            </View>
          </View>
        )}
      </View>
      <View style={styles.qMeta}>
        <PDFDiffBadge d={q.difficulty} />
        <Text style={styles.qMarks}><Text style={styles.qMarksVal}>[{q.marks}]</Text> {q.marks===1?"mark":"marks"}</Text>
      </View>
    </View>
  );
}

/* ── Main Document ── */
interface Props {
  paper:   GeneratedPaper;
  dueDate?: string;
}

export function PaperPDFDocument({ paper, dueDate }: Props) {
  let qCounter = 1;

  return (
    <Document title={paper.paperTitle} author="VedaAI Assessment Creator">
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerSchool}>ACADEMIC EXAMINATION · {new Date().getFullYear()}</Text>
          <Text style={styles.headerTitle}>{paper.paperTitle}</Text>
          <Text style={styles.headerSub}>{paper.subject}</Text>
        </View>

        {/* Meta */}
        <View style={styles.metaStrip}>
          <Text style={styles.metaItem}>Class: <Text style={styles.metaVal}>{paper.grade}</Text></Text>
          <Text style={styles.metaItem}>Time: <Text style={styles.metaVal}>{paper.duration}</Text></Text>
          <Text style={styles.metaItem}>Max Marks: <Text style={styles.metaVal}>{paper.totalMarks}</Text></Text>
          <Text style={styles.metaItem}>Date: <Text style={styles.metaVal}>{dueDate || new Date().toLocaleDateString()}</Text></Text>
        </View>

        {/* Student info */}
        <View style={styles.stuRow}>
          {["Student Name", "Roll Number", "Section"].map((lbl) => (
            <View key={lbl} style={styles.stuField}>
              <Text style={styles.stuLabel}>{lbl}</Text>
              <View style={styles.stuLine} />
            </View>
          ))}
        </View>

        {/* General instructions */}
        {paper.generalInstructions?.length > 0 && (
          <View style={styles.instrBlock}>
            <Text style={styles.instrTitle}>General Instructions</Text>
            {paper.generalInstructions.map((g, i) => (
              <Text key={i} style={styles.instrItem}>{i+1}. {g}</Text>
            ))}
          </View>
        )}

        {/* Sections */}
        {paper.sections?.map((sec) => {
          const startNo = qCounter;
          qCounter += sec.questions?.length ?? 0;
          return (
            <View key={sec.id} style={styles.section}>
              <View style={styles.secHeaderRow}>
                <Text style={styles.secBadge}>Section {sec.id}</Text>
                <View style={styles.secInfo}>
                  <Text style={styles.secType}>{sec.type}</Text>
                  <Text style={styles.secInstr}>{sec.instruction}</Text>
                </View>
                <View>
                  <Text style={styles.secMarksVal}>{sec.totalMarks}</Text>
                  <Text style={styles.secMarks}>marks</Text>
                </View>
              </View>
              <View style={styles.secDivider} />
              {sec.questions?.map((q, i) => (
                <PDFQuestion key={i} q={q} no={startNo + i} />
              ))}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
