import { useEffect, useRef, useState } from "react";
import { loadPicture, loadPictureFile } from "./picture";
import sampleUrl from "./sample.png";

interface PictureInputProps {
  picture: HTMLCanvasElement | null;
  onChange: (picture: HTMLCanvasElement | null) => void;
  loading: boolean;
  onLoading: (loading: boolean) => void;
}

export function PictureInput({ picture, onChange, loading, onLoading }: PictureInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Only the latest choice counts, however long an earlier one takes. */
  const latest = useRef(0);

  async function open(load: Promise<HTMLCanvasElement>) {
    const turn = ++latest.current;
    onLoading(true);
    setFailed(false);
    try {
      const next = await load;
      // Matching blocks holds up the page, so let the spinner appear first.
      await painted();
      if (turn !== latest.current) return;
      onChange(next);
    } catch {
      if (turn !== latest.current) return;
      setFailed(true);
    }
    onLoading(false);
  }

  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (file) void openRef.current(loadPictureFile(file));
    };
    addEventListener("paste", onPaste);
    return () => removeEventListener("paste", onPaste);
  }, []);

  return (
    <div
      className="picture-input"
      data-dragging={dragging || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) void open(loadPictureFile(file));
      }}
    >
      {loading ? (
        <p className="loading" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading picture…
        </p>
      ) : (
        picture && <Thumbnail picture={picture} />
      )}
      <div className="picture-buttons">
        <button type="button" className={picture ? "button" : "button primary"} onClick={() => input.current?.click()}>
          {picture ? "Change picture" : "Choose a picture"}
        </button>
        {picture ? (
          <button type="button" className="button" disabled={loading} onClick={() => onChange(null)}>
            Remove
          </button>
        ) : (
          <button type="button" className="button" onClick={() => open(loadPicture(sampleUrl))}>
            Try a sample
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void open(loadPictureFile(file));
          e.target.value = "";
        }}
      />
      {!picture && <p className="hint">You can also drop or paste one here. It stays on your device.</p>}
      {failed && (
        <p className="hint" role="alert">
          That file didn't open as a picture. Try a JPG, PNG or WebP.
        </p>
      )}
    </div>
  );
}

/** Resolves once the browser has had a chance to draw. */
const painted = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));

function Thumbnail({ picture }: { picture: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.width = picture.width;
    canvas.height = picture.height;
    canvas.getContext("2d")?.drawImage(picture, 0, 0);
  }, [picture]);
  return <canvas ref={ref} className="thumbnail" role="img" aria-label="Your picture" />;
}
