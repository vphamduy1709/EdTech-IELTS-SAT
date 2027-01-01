import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import { GraduationCap } from "lucide-react";
import { useEffect } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { AuthDialog } from "../auth/AuthDialog.tsx";
import { authLink } from "../auth/authLink.ts";
import { roleHome } from "../auth/roleHome.ts";
import { useAuth } from "../auth/useAuth.ts";
import { FeatureTabs } from "./FeatureTabs.tsx";
import { StepsArc } from "./StepsArc.tsx";
import studentHomePhone from "./images/student-home-phone.webp";
import teacherOverview from "./images/teacher-overview.webp";
import teacherOverviewPhone from "./images/teacher-overview-phone.webp";
import "./landing.css";

const COMPARISON = [
  ["Giao bài", "Gửi file vào nhóm Zalo, tối hôm sau đã trôi", "Giao một lần cho cả lớp, có giờ mở và deadline"],
  ["Làm bài", "Google Forms, không giống màn hình thi thật", "Phòng thi chia đôi màn hình, có đồng hồ"],
  ["Chấm Writing", "Ghi chú trong Google Docs, tự cộng band", "Form TR, CC, LR, GRA, band tự làm tròn"],
  ["Theo dõi", "Nhắn hỏi từng em đã làm chưa", "Danh sách ai đã nộp, lúc nào, ai chưa"],
];

const FAQ = [
  ["Hiện có những kỹ năng nào?", "Reading và Writing Task 2. Listening và Speaking chưa có trong bản đầu tiên."],
  ["Học sinh mất mạng giữa giờ thì sao?", "Các em vẫn làm tiếp được. Câu trả lời lưu trên máy và tự gửi lên khi có mạng lại. Hết giờ mà mạng chập chờn, hệ thống nhận bài trễ tối đa 30 giây."],
  ["Band trên hệ thống có phải điểm IELTS chính thức không?", "Không. Đây là band ước tính để luyện thi. Điểm chính thức chỉ có khi thi tại đơn vị tổ chức IELTS."],
  ["Đề của tôi có bị người khác thấy không?", "Không. Đề bạn soạn chỉ bạn và các lớp được giao mới mở được, và nội dung bị khóa sau khi giao."],
];

/**
 * Trang giới thiệu kiêm đăng nhập. `/`, `/login` và `/register` dùng chung trang này;
 * hai route sau mở form trong hộp thoại nên trang phía sau giữ nguyên vị trí cuộn.
 */
// AC: AC1-US-AUTH-04, AC5-US-AUTH-04, AC6-US-AUTH-04, AC7-US-AUTH-04, AC8-US-AUTH-04, AC9-US-AUTH-04
export function LandingPage() {
  const { user } = useAuth();
  const { pathname, search } = useLocation();

  // Vào app từ cuối trang thì màn sau phải bắt đầu ở đầu trang.
  useEffect(() => () => { document.documentElement.scrollTop = 0; }, []);

  // `/login` tự xử lý người đã đăng nhập vì còn luồng `?reauth=1` của phòng thi (T-028).
  if (user && pathname === "/") return <Navigate to={roleHome(user.role)} replace />;

  const login = authLink("/login", search);
  const register = authLink("/register", search);
  const registerTeacher = authLink("/register", search, "TEACHER");

  return (
    <div className="lp">
      <header className="lp-top">
        <div className="lp-wrap">
          <a className="lp-logo" href="#dau-trang"><span><GraduationCap aria-hidden="true" /></span>IELTS Prep</a>
          <nav aria-label="Các phần của trang">
            <a href="#so-sanh">So sánh</a>
            <a href="#tinh-nang">Tính năng</a>
            <a href="#cac-buoc">Các bước</a>
            <a href="#hoi-dap">Hỏi đáp</a>
          </nav>
          <div className="lp-top-actions">
            <Link className="lp-button lp-button-small lp-button-quiet" to={login}>Đăng nhập</Link>
            <Link className="lp-button lp-button-small" to={register}>Tạo tài khoản</Link>
          </div>
        </div>
      </header>

      <main id="dau-trang">
        <section className="lp-hero">
          <p className="lp-audience">Cho giáo viên và lớp luyện thi IELTS</p>
          <h1>Giao đề, thi thử và chấm IELTS ở cùng một nơi</h1>
          <p className="lp-lead">Học sinh làm bài trên giao diện như thi máy. Bạn chấm Writing theo 4 tiêu chí và biết ngay ai chưa nộp.</p>
          <div className="lp-hero-actions">
            <Link className="lp-button lp-button-main" to={registerTeacher}>Tạo tài khoản giáo viên</Link>
            <Link className="lp-button" to={login}>Đăng nhập</Link>
          </div>
          <figure className="lp-frame lp-night">
            <figcaption><span className="lp-soon">Sắp có</span>Tổng quan các lớp và lời nhắc gửi tới học sinh</figcaption>
            <picture>
              <source media="(max-width: 760px)" srcSet={teacherOverviewPhone} width={975} height={2050} />
              <img className="lp-frame-teacher" src={teacherOverview} width={2560} height={1680} alt="Màn Tổng quan của giáo viên: số liệu ba lớp, danh sách 6 học sinh cần chú ý và band trung bình từng lớp" />
            </picture>
            <img className="lp-frame-student" src={studentHomePhone} width={780} height={1688} alt="Điện thoại của học sinh vừa nhận lời nhắc nộp bài Writing từ giáo viên" />
          </figure>
        </section>

        <section className="lp-block" id="so-sanh">
          <div className="lp-wrap">
            <h2>Một bài tập đang phải đi qua bốn nơi</h2>
            <p className="lp-intro">Đề gửi trong Zalo, bài làm ở Google Forms, nhận xét ở Google Docs, điểm chép tay vào bảng tính. IELTS Prep gom cả vòng đó lại.</p>
            <div className="lp-compare">
              <div className="lp-compare-head" aria-hidden="true"><span /><span>Đang làm</span><span>Với IELTS Prep</span></div>
              {COMPARISON.map(([job, before, after]) => (
                <div key={job}>
                  <h3>{job}</h3>
                  <p className="lp-before">{before}</p>
                  <p className="lp-after"><span>{after}</span></p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <FeatureTabs />
        <StepsArc registerTo={registerTeacher} />

        <section className="lp-block lp-faq" id="hoi-dap">
          <div className="lp-wrap">
            <h2>Giáo viên hay hỏi</h2>
            <div>
              {FAQ.map(([question, answer], index) => (
                <details key={question} open={index === 0}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-last">
          <div className="lp-wrap">
            <div>
              <h2>Giao bài đầu tiên ngay tối nay</h2>
              <p>Tạo tài khoản bằng email, mở lớp, gửi mã cho học sinh.</p>
            </div>
            <Link className="lp-button" to={registerTeacher}>Tạo tài khoản giáo viên</Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <p>IELTS là nhãn hiệu của các đơn vị sở hữu kỳ thi. IELTS Prep là nền tảng luyện tập độc lập, không liên kết với các đơn vị này.</p>
          <span>Tên và số liệu trong ảnh là ví dụ.</span>
        </div>
      </footer>

      {pathname !== "/" && <AuthDialog><Outlet /></AuthDialog>}
    </div>
  );
}
