import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LanguageProvider, LANG_STORAGE_KEY } from "@/lib/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

describe("RTL direction for tabs and dialogs", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders Tabs and DialogContent in rtl when Arabic is active", () => {
    const { container } = render(
      <LanguageProvider>
        <Tabs defaultValue="basic">
          <TabsList>
            <TabsTrigger value="basic">المواصفات</TabsTrigger>
          </TabsList>
          <TabsContent value="basic">محتوى</TabsContent>
        </Tabs>
        <Dialog open>
          <DialogContent>
            <DialogTitle>عنوان</DialogTitle>
            <DialogDescription>وصف</DialogDescription>
          </DialogContent>
        </Dialog>
      </LanguageProvider>,
    );

    expect(container.querySelector("[data-orientation='horizontal']")?.getAttribute("dir")).toBe(
      "rtl",
    );
    expect(document.querySelector("[role='dialog']")?.getAttribute("dir")).toBe("rtl");
  });

  it("switches Tabs and DialogContent to ltr when English is stored", () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, "en");
    const { container } = render(
      <LanguageProvider>
        <Tabs defaultValue="basic">
          <TabsList>
            <TabsTrigger value="basic">Specifications</TabsTrigger>
          </TabsList>
          <TabsContent value="basic">Content</TabsContent>
        </Tabs>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      </LanguageProvider>,
    );

    expect(container.querySelector("[data-orientation='horizontal']")?.getAttribute("dir")).toBe(
      "ltr",
    );
    expect(document.querySelector("[role='dialog']")?.getAttribute("dir")).toBe("ltr");
  });
});