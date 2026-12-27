import { Icon } from "@/components/Icon";

const WHATSAPP = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20this%20lesson%20video%20is%20not%20playing%3A%20";

/** Shown in place of one video that will not play, e.g. its file is still being uploaded. */
export function VideoNotice({ lesson, onRetry }: { lesson: string; onRetry: () => void }) {
  return (
    <div className="vnote vnote--player" role="status">
      <span className="vnote__icon"><Icon name="video" size={26} /></span>
      <div>
        <strong>This video isn&apos;t playing</strong>
        <p>It may still be uploading, or your connection dropped. The other lessons are not affected.</p>
        <div className="vnote__acts">
          <button type="button" className="pill pill--dark" onClick={onRetry}>Try again</button>
          <a href={WHATSAPP + encodeURIComponent(lesson)} target="_blank" rel="noopener">Tell us on WhatsApp</a>
        </div>
      </div>
    </div>
  );
}
