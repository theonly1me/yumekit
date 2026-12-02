import { InlineText } from "../../board/InlineText.js";
import "./projectBar.css";

export function ProjectBar(props: {
  projectName: string;
  exportLabel: string;
  onRename: (name: string) => void;
  onBoard: () => void;
  onCut: () => void;
  onExport: () => void;
  onSettings: () => void;
}) {
  return (
    <header className="project-bar">
      <div className="identity">
        <p className="wordmark">yumekit</p>
        <InlineText
          as="p"
          className="project-name"
          text={props.projectName}
          label="Name of the film"
          onSave={(name) => {
            props.onRename(name.slice(0, 40));
          }}
        />
      </div>
      <nav className="place-tabs" aria-label="Places">
        <button type="button" aria-current="page" onClick={props.onBoard}>
          Board
        </button>
        <button type="button" onClick={props.onCut}>
          Cut
        </button>
      </nav>
      <div className="bar-actions">
        <button type="button" onClick={props.onExport}>
          {props.exportLabel}
        </button>
        <button type="button" onClick={props.onSettings}>
          Settings
        </button>
      </div>
    </header>
  );
}
