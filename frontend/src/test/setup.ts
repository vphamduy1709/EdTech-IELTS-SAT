import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// Mặc định findBy*/waitFor chỉ chờ 1000 ms. Các luồng phòng thi chạm IndexedDB và timer thật (banner kết nối lại
// hiện sau 800 ms), nên máy chậm hoặc khi bật coverage có thể vượt ngưỡng đó và làm test fail ngẫu nhiên.
configure({ asyncUtilTimeout: 5000 });

// vitest không bật globals nên RTL không tự dọn DOM giữa các test.
afterEach(() => {
  cleanup();
});

// jsdom chưa cài đặt hộp thoại modal; trang đăng nhập mở bằng showModal().
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

// Node 22+ có sẵn `localStorage` toàn cục (thử nghiệm); khi không có --localstorage-file
// nó trả về giá trị hỏng và che mất localStorage của jsdom. Thay bằng bản bộ nhớ đơn giản.
if (typeof window.localStorage?.getItem !== "function") {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
}
