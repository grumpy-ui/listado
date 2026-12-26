import { NavLink } from "react-router-dom";
import { SketchUnderline } from "./SketchIcons";
import { fmt } from "../i18n/inventory";
import "./NotebookTabs.css";

// "List · Inventory" tabs, like paper tabs pinned to the top of the page.
// They are links, so each section has its own URL and works offline.
function NotebookTabs({ listId, text, restockCount }) {
  const base = `/list/${encodeURIComponent(listId)}`;
  const tabClass = ({ isActive }) =>
    `notebook-tab${isActive ? " notebook-tab--active" : ""}`;

  return (
    <nav className="notebook-tabs" aria-label={text.tabsLabel}>
      <NavLink to={base} end className={tabClass}>
        <span>{text.tabList}</span>
        <SketchUnderline className="notebook-tab__underline" />
      </NavLink>
      <span className="notebook-tabs__dot" aria-hidden="true">
        ·
      </span>
      <NavLink to={`${base}/inventory`} className={tabClass}>
        <span>{text.tabInventory}</span>
        {restockCount > 0 && (
          <span
            className="notebook-tab__count"
            aria-label={fmt(text.restockCount, { count: restockCount })}
          >
            {restockCount}
          </span>
        )}
        <SketchUnderline className="notebook-tab__underline" />
      </NavLink>
    </nav>
  );
}

export default NotebookTabs;
