import { Download } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../../lib/useResource.ts";
import { downloadClassScores, getClassDashboard } from "./class-dashboard.api.ts";
import "./class-dashboard.css";

const percent = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 });
const band = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

export function ClassDashboard({ classId, classRevision }: { classId: string; classRevision: number }) {
  const [revision, reload] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const pendingDownload = useRef<AbortController | null>(null);
  const load = useCallback(() => getClassDashboard(classId), [classId]);
  const { data, error, loading } = useResource(load, revision + classRevision);

  useEffect(() => () => pendingDownload.current?.abort(), []);

  async function exportScores() {
    if (pendingDownload.current) return;
    const controller = new AbortController();
    pendingDownload.current = controller;
    setExportError("");
    setExporting(true);
    try {
      await downloadClassScores(classId, controller.signal);
    } catch (reason) {
      if (!controller.signal.aborted) {
        setExportError(reason instanceof Error ? reason.message : "Không tải được bảng điểm.");
      }
    } finally {
      pendingDownload.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }

  return (
    <section className="classroom-panel class-dashboard" aria-labelledby="class-dashboard-title">
      <header className="classroom-heading class-dashboard-header">
        <h2 id="class-dashboard-title">Thống kê lớp</h2>
        <div className="classroom-actions">
          <button type="button" disabled={loading} onClick={() => reload(value => value + 1)}>Tải lại</button>
          <button type="button" disabled={!data || exporting} onClick={() => void exportScores()}>
            <Download size={16} aria-hidden="true" />{exporting ? "Đang tải CSV…" : "Xuất CSV"}
          </button>
        </div>
      </header>
      {loading && <p className="class-dashboard-message" role="status">Đang tải thống kê…</p>}
      {(error || exportError) && <p className="class-dashboard-message classroom-error" role="alert">{error || exportError}</p>}
      {data && (data.assignments.length === 0
        ? <p className="class-dashboard-message">Lớp chưa có bài được giao.</p>
        : <div className="classroom-table-wrap" role="region" aria-label="Bảng thống kê có thể cuộn ngang" tabIndex={0}>
          <table className="classroom-table class-dashboard-table" aria-label="Thống kê theo bài đã giao">
            <thead>
              <tr><th scope="col">Bài đã giao</th><th scope="col">Đã nộp</th><th scope="col">Tỷ lệ nộp</th><th scope="col">Band trung bình</th></tr>
            </thead>
            <tbody>{data.assignments.map(row => (
              <tr key={row.assignmentId}>
                <th scope="row"><Link to={`/teacher/assignments/${row.assignmentId}/submissions`}>{row.title}</Link></th>
                <td className="class-dashboard-number">{row.submittedCount}/{row.eligibleCount}</td>
                <td className="class-dashboard-number">{row.submissionRate === null
                  ? <span aria-label="Chưa có học sinh đủ điều kiện">—</span>
                  : <div className="class-dashboard-rate">
                    <progress value={row.submissionRate} max={1} aria-hidden="true" />
                    {percent.format(row.submissionRate)}
                  </div>}</td>
                <td className="class-dashboard-number">{row.meanBand === null
                  ? <span aria-label="Chưa có điểm công khai">—</span>
                  : band.format(row.meanBand)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>)}
    </section>
  );
}
