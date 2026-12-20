// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ImageViewer } from "@/components/qurtapedia/image-viewer";
import { ImageDots } from "@/components/qurtapedia/image-dots";
import { CardImages } from "@/components/qurtapedia/card-images";

const images = [
  { url: "/front.png", label: "الوجه الأمامي" },
  { url: "/back.png", label: "الوجه الخلفي" },
  { url: "/extra.png", label: "صورة إضافية" },
];
afterEach(cleanup);
describe("استعراض الصور", () => {
  it("يعرض الوجه الأمامي عند الانتقال إلى عملة أخرى", () => {
    const note = { q_id: "TEST", front_face: "/front.png", back_face: "/back.png", additional_images: [] };
    const { rerender } = render(<CardImages note={note} active />);
    fireEvent.click(screen.getByRole("button", { name: "عرض الوجه الخلفي" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", "/back.png");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<CardImages note={note} active={false} />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/front.png");
  });
  it("يتيح تعطيل أداة اليد بعد التكبير", () => {
    render(<ImageViewer images={images} onClose={() => {}} />);
    const hand = screen.getByRole("button", { name: "تحريك الصورة بالسحب" });
    expect(hand).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^تكبير$/ }));
    expect(hand).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(hand);
    expect(hand).toHaveAttribute("aria-pressed", "false");
  });
  it("يعيد التكبير إلى 100% عند الانتقال بالسهم والنقطة ولوحة المفاتيح", () => {
    render(<ImageViewer images={images} initialIndex={1} onClose={() => {}} />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/back.png");
    fireEvent.click(screen.getByRole("button", { name: /^تكبير$/ }));
    expect(screen.getByText("150%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "الصورة التالية" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", "/extra.png");
    expect(screen.getByText("100%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^تكبير$/ }));
    fireEvent.click(screen.getByRole("button", { name: "عرض الوجه الأمامي" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", "/front.png");
    expect(screen.getByText("100%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^تكبير$/ }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/back.png");
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
  it("يسمح بتصغير الصورة دون حجم الاحتواء", () => {
    render(<ImageViewer images={images} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /^تصغير$/ }));
    expect(screen.getByText("50%")).toBeInTheDocument();
  });
  it("لا يقدم تنقلاً لصورة وحيدة", () => {
    render(<ImageDots images={[images[0]!]} index={0} onSelect={() => {}} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});