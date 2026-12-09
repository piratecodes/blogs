import toast from "react-hot-toast";
import { trackPendingUpload } from "@/lib/client-media";

export function createJoditConfig({
  folder = "editor",
  minHeight = 360,
  placeholder = "Start writing...",
} = {}) {
  return {
    readonly: false,
    minHeight,
    placeholder,
    toolbarAdaptive: false,
    enableDragAndDropFileToEditor: true,
    uploader: {
      url: `/api/media/upload?folder=${encodeURIComponent(folder)}`,
      insertImageAsBase64URI: false,
      withCredentials: true,
      format: "json",
      method: "POST",
      imagesExtensions: ["jpg", "jpeg", "png", "gif", "webp", "avif"],
      isSuccess(resp) {
        return Boolean(resp?.success);
      },
      getMessage(resp) {
        if (Array.isArray(resp?.data?.messages) && resp.data.messages.length > 0) {
          return resp.data.messages.join(" ");
        }
        return resp?.error || "Image upload failed";
      },
      process(resp) {
        if (Array.isArray(resp?.data?.files)) {
          resp.data.files.forEach(trackPendingUpload);
        }
        return (
          resp?.data || {
            files: [],
            isImages: [],
            baseurl: "",
            messages: [resp?.error || "Image upload failed"],
          }
        );
      },
      error(e) {
        toast.error(e?.message || "Image upload failed");
      },
      defaultHandlerError(e) {
        toast.error(e?.message || "Image upload failed");
      },
    },
  };
}
