import React, { Suspense, useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import Magnetic from "../ui/Magnetic";
import { profile } from "../content";
import pdf from "../Assets/Anish_Rao_Toorpu_Resume.pdf";
import "./resume.css";

const fileName = `${profile.name.replace(/\s+/g, "-")}-resume.pdf`;
const LETTER = 8.5 / 11;

/** Blank sheet holding the space while the PDF loads. */
const Sheet = ({ ratio = LETTER, children }) => (
  <div className="resume-sheet" style={{ aspectRatio: String(ratio) }}>{children}</div>
);
const Loading = () => <Sheet><p className="resume-loading" role="status">Loading the resume</p></Sheet>;
const Failed = () => (
  <div className="resume-failed" role="alert">
    <h2>The preview did not load</h2>
    <p className="muted">
      <a className="link" href={pdf} download={fileName}>Download resume</a> to read it on your device, or reload the page to try again.
    </p>
  </div>
);

class PreviewBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Failed /> : this.props.children; }
}

/**
 * react-pdf is heavy, so it is only fetched on this page. The webpack 5 entry
 * bundles a worker of the same pdf.js version, so nothing comes from a CDN.
 */
const Preview = React.lazy(async () => {
  const [{ Document, Page }] = await Promise.all([
    import("react-pdf/dist/esm/entry.webpack5"),
    import("react-pdf/dist/esm/Page/AnnotationLayer.css"),
  ]);

  function PdfPages({ width }) {
    const [ratios, setRatios] = useState([]);
    const loaded = async (doc) => {
      const pages = await Promise.all(Array.from({ length: doc.numPages }, (_, index) => doc.getPage(index + 1)));
      setRatios(pages.map((page) => {
        const { width: w, height: h } = page.getViewport({ scale: 1 });
        return w / h;
      }));
    };
    return (
      <Document file={pdf} onLoadSuccess={loaded} loading={<Loading />} error={<Failed />} externalLinkTarget="_blank">
        {ratios.length === 0 && <Loading />}
        {ratios.length > 0 && width < 560 && <p className="resume-hint">Tap the page to read it full size.</p>}
        {ratios.map((ratio, index) => (
          <Sheet key={index} ratio={ratio}>
            <Page pageNumber={index + 1} width={width} loading="" error={<Failed />} />
            {width < 560 && (
              <a className="resume-zoom" href={pdf} target="_blank" rel="noopener noreferrer" aria-label="Read the resume full size" />
            )}
          </Sheet>
        ))}
      </Document>
    );
  }
  return { default: PdfPages };
});

/** Width of the element in whole pixels; later changes settle before the PDF redraws. */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const measure = () => setWidth(Math.floor(ref.current?.clientWidth || 0));
    measure();
    let timer;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, 150);
    });
    observer.observe(ref.current);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, []);
  return [ref, width];
}

export default function Resume() {
  const [ref, width] = useWidth();
  return (
    <section className="wrap page-top resume-page">
      <div className="resume-head">
        <div>
          <h1>Resume</h1>
          <p className="lede resume-lede">Read it here, or take the PDF to share with your team.</p>
        </div>
        <div className="resume-actions">
          <Magnetic>
            <a className="btn btn-solid" href={pdf} download={fileName}><Download size="1.125rem" aria-hidden="true" />Download resume</a>
          </Magnetic>
          <a className="btn btn-quiet" href={pdf} target="_blank" rel="noopener noreferrer">Open in new tab</a>
        </div>
      </div>
      <div className="resume-pages" ref={ref}>
        <PreviewBoundary>
          <Suspense fallback={<Loading />}>{width > 0 ? <Preview width={width} /> : <Loading />}</Suspense>
        </PreviewBoundary>
      </div>
    </section>
  );
}
