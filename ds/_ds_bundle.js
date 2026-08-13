/* @ds-bundle: {"format":4,"namespace":"CrextioDesignSystem_db117b","components":[{"name":"Badge","sourcePath":"components/core/Badge.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Card","sourcePath":"components/core/Card.jsx"},{"name":"Chip","sourcePath":"components/core/Chip.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"Avatar","sourcePath":"components/data/Avatar.jsx"},{"name":"AvatarGroup","sourcePath":"components/data/Avatar.jsx"},{"name":"DisclosureRow","sourcePath":"components/data/DisclosureRow.jsx"},{"name":"DonutTimer","sourcePath":"components/data/DonutTimer.jsx"},{"name":"MiniBarChart","sourcePath":"components/data/MiniBarChart.jsx"},{"name":"SegmentedProgress","sourcePath":"components/data/SegmentedProgress.jsx"},{"name":"StatFigure","sourcePath":"components/data/StatFigure.jsx"},{"name":"TaskRow","sourcePath":"components/data/TaskRow.jsx"},{"name":"Checkbox","sourcePath":"components/forms/Checkbox.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"Select","sourcePath":"components/forms/Select.jsx"},{"name":"Switch","sourcePath":"components/forms/Switch.jsx"},{"name":"PillTabs","sourcePath":"components/navigation/PillTabs.jsx"},{"name":"TopBar","sourcePath":"components/navigation/TopBar.jsx"}],"sourceHashes":{"components/core/Badge.jsx":"556825c64fd2","components/core/Button.jsx":"7b0fdf051c2d","components/core/Card.jsx":"892571b68509","components/core/Chip.jsx":"9631d66fcc47","components/core/Icon.jsx":"88b791092e6e","components/core/IconButton.jsx":"10b3dbcdf1df","components/data/Avatar.jsx":"1c957d29c0b9","components/data/DisclosureRow.jsx":"0c7bf49ef92b","components/data/DonutTimer.jsx":"d6a26db73744","components/data/MiniBarChart.jsx":"56ad63193d99","components/data/SegmentedProgress.jsx":"e4cc5b0b0872","components/data/StatFigure.jsx":"d87ea41b4166","components/data/TaskRow.jsx":"170c3ca1d8bb","components/forms/Checkbox.jsx":"9c7af145ec14","components/forms/Input.jsx":"8f741dbc0439","components/forms/Select.jsx":"09c9887e0a12","components/forms/Switch.jsx":"7f1a1184b1fc","components/navigation/PillTabs.jsx":"16d6eeb4681d","components/navigation/TopBar.jsx":"a706012186f2","ui_kits/webapp/AppShell.jsx":"cf87dea4426a","ui_kits/webapp/DashboardScreen.jsx":"cc8b0c4b0ad6","ui_kits/webapp/PipelineScreen.jsx":"3d5a782e1e33","ui_kits/webapp/ProjectScreen.jsx":"81e5273b348a","ui_kits/webapp/data.js":"08385112f74c"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.CrextioDesignSystem_db117b = window.CrextioDesignSystem_db117b || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/core/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const TONES = {
  blue: {
    background: "var(--blue-500)",
    color: "#fff"
  },
  navy: {
    background: "var(--navy-800)",
    color: "#fff"
  },
  tint: {
    background: "var(--blue-50)",
    color: "var(--blue-600)"
  },
  neutral: {
    background: "var(--grey-100)",
    color: "var(--ink-600)"
  },
  outline: {
    background: "transparent",
    color: "var(--ink-600)",
    boxShadow: "inset 0 0 0 1px var(--border-subtle)"
  },
  success: {
    background: "var(--success-50)",
    color: "var(--success-500)"
  },
  warning: {
    background: "var(--warning-50)",
    color: "var(--warning-500)"
  },
  danger: {
    background: "var(--danger-50)",
    color: "var(--danger-500)"
  }
};

/** Small non-interactive status pill. */
function Badge({
  tone = "neutral",
  children,
  style,
  ...rest
}) {
  const t = TONES[tone] || TONES.neutral;
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      height: 24,
      padding: "0 10px",
      borderRadius: "var(--r-pill)",
      font: "var(--type-micro)",
      letterSpacing: "var(--ls-body)",
      ...t,
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Badge.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const SIZES = {
  sm: {
    height: "var(--control-h-sm)",
    padding: "0 12px",
    font: "var(--type-micro)"
  },
  md: {
    height: "var(--control-h-md)",
    padding: "0 16px",
    font: "var(--type-label)"
  },
  lg: {
    height: "var(--control-h-lg)",
    padding: "0 22px",
    font: "var(--type-body)"
  }
};
const VARIANTS = {
  primary: {
    background: "var(--action-primary)",
    color: "#fff",
    border: "1px solid transparent",
    hover: "var(--action-primary-hover)"
  },
  solid: {
    background: "var(--action-solid)",
    color: "#fff",
    border: "1px solid transparent",
    hover: "var(--action-solid-hover)"
  },
  secondary: {
    background: "var(--white)",
    color: "var(--ink-900)",
    border: "1px solid var(--border-subtle)",
    hover: "var(--grey-100)"
  },
  tint: {
    background: "var(--blue-50)",
    color: "var(--blue-600)",
    border: "1px solid transparent",
    hover: "var(--blue-100)"
  },
  ghost: {
    background: "transparent",
    color: "var(--ink-600)",
    border: "1px solid transparent",
    hover: "var(--grey-100)"
  }
};

/** Pill-shaped action. Launchpad buttons are always fully rounded. */
function Button({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  disabled,
  fullWidth,
  children,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const v = VARIANTS[variant] || VARIANTS.primary;
  const s = SIZES[size] || SIZES.md;
  return /*#__PURE__*/React.createElement("button", _extends({
    disabled: disabled,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false);
      setPress(false);
    },
    onMouseDown: () => setPress(true),
    onMouseUp: () => setPress(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      height: s.height,
      padding: s.padding,
      font: s.font,
      letterSpacing: "var(--ls-body)",
      width: fullWidth ? "100%" : undefined,
      borderRadius: "var(--r-pill)",
      border: v.border,
      whiteSpace: "nowrap",
      flex: "0 0 auto",
      cursor: disabled ? "not-allowed" : "pointer",
      background: disabled ? "var(--grey-200)" : hover && !press ? v.hover : v.background,
      color: disabled ? "var(--ink-400)" : v.color,
      transform: press && !disabled ? "scale(.97)" : "none",
      transition: "var(--transition-control)",
      ...style
    }
  }, rest), icon, children, iconRight);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/core/Card.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const TONES = {
  default: {
    background: "var(--surface-card)",
    color: "var(--text-body)",
    border: "1px solid rgba(20,46,86,.05)",
    shadow: "var(--shadow-card)"
  },
  panel: {
    background: "var(--surface-panel)",
    color: "var(--text-on-dark)",
    border: "1px solid var(--border-on-dark)",
    shadow: "var(--shadow-panel)"
  },
  tint: {
    background: "var(--surface-tint)",
    color: "var(--text-body)",
    border: "1px solid rgba(22,104,227,.08)",
    shadow: "var(--shadow-hairline)"
  },
  sunken: {
    background: "var(--surface-sunken)",
    color: "var(--text-body)",
    border: "1px solid transparent",
    shadow: "none"
  },
  glass: {
    background: "var(--surface-glass)",
    color: "var(--text-body)",
    border: "1px solid rgba(255,255,255,.7)",
    shadow: "var(--shadow-hairline)"
  }
};

/** The dashboard's base surface: 20px radius, hairline border, soft blue-tinted shadow. */
function Card({
  tone = "default",
  title,
  action,
  padding,
  radius,
  children,
  style,
  ...rest
}) {
  const t = TONES[tone] || TONES.default;
  return /*#__PURE__*/React.createElement("section", _extends({
    style: {
      background: t.background,
      color: t.color,
      border: t.border,
      boxShadow: t.shadow,
      borderRadius: radius || (tone === "panel" ? "var(--r-2xl)" : "var(--r-xl)"),
      padding: padding ?? "var(--pad-card)",
      backdropFilter: tone === "glass" ? "var(--blur-glass)" : undefined,
      ...style
    }
  }, rest), (title || action) && /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      font: "var(--type-card-title)",
      color: tone === "panel" ? "var(--text-on-dark)" : "var(--text-heading)",
      letterSpacing: "var(--ls-heading)",
      whiteSpace: "nowrap"
    }
  }, title), action), children);
}
Object.assign(__ds_scope, { Card });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Card.jsx", error: String((e && e.message) || e) }); }

// components/core/Chip.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Selectable filter chip — the month/segment selectors above the calendar. */
function Chip({
  selected,
  onClick,
  icon,
  children,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("button", _extends({
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      height: 30,
      padding: "0 14px",
      borderRadius: "var(--r-pill)",
      cursor: "pointer",
      font: "var(--type-label)",
      whiteSpace: "nowrap",
      flex: "0 0 auto",
      border: "1px solid " + (selected ? "transparent" : "var(--border-subtle)"),
      background: selected ? "var(--navy-800)" : hover ? "var(--grey-100)" : "var(--white)",
      color: selected ? "#fff" : "var(--ink-600)",
      transition: "var(--transition-control)",
      ...style
    }
  }, rest), icon, children);
}
Object.assign(__ds_scope, { Chip });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Chip.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
const pascal = n => n.split(/[-_]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join("");

/** Lucide glyph. Requires the lucide UMD script on the page (see readme ICONOGRAPHY). */
function Icon({
  name,
  size = 18,
  strokeWidth = 1.75,
  color = "currentColor",
  style
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const l = typeof window !== "undefined" && window.lucide;
    const host = ref.current;
    if (!l || !host) return;
    const def = (l.icons || {})[pascal(name)];
    if (!def) return;
    host.innerHTML = "";
    const svg = l.createElement(def);
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("stroke-width", strokeWidth);
    svg.setAttribute("stroke", "currentColor");
    host.appendChild(svg);
  }, [name, size, strokeWidth]);
  return /*#__PURE__*/React.createElement("span", {
    ref: ref,
    "aria-hidden": "true",
    style: {
      display: "inline-flex",
      width: size,
      height: size,
      color,
      flex: "0 0 auto",
      ...style
    }
  });
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const TONES = {
  plain: {
    background: "var(--white)",
    color: "var(--ink-600)",
    border: "1px solid var(--border-subtle)",
    hover: "var(--grey-100)"
  },
  bare: {
    background: "transparent",
    color: "var(--ink-500)",
    border: "1px solid transparent",
    hover: "var(--grey-100)"
  },
  primary: {
    background: "var(--action-primary)",
    color: "#fff",
    border: "1px solid transparent",
    hover: "var(--action-primary-hover)"
  },
  solid: {
    background: "var(--action-solid)",
    color: "#fff",
    border: "1px solid transparent",
    hover: "var(--action-solid-hover)"
  }
};

/** Circular icon-only control — top-bar utilities, card corner actions, media transport. */
function IconButton({
  icon,
  tone = "plain",
  size = 34,
  iconSize,
  label,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const t = TONES[tone] || TONES.plain;
  return /*#__PURE__*/React.createElement("button", _extends({
    "aria-label": label,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      width: size,
      height: size,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "var(--r-pill)",
      border: t.border,
      cursor: "pointer",
      background: hover ? t.hover : t.background,
      color: t.color,
      transition: "var(--transition-control)",
      padding: 0,
      ...style
    }
  }, rest), typeof icon === "string" ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: iconSize || Math.round(size * 0.48)
  }) : icon);
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/data/Avatar.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Circular photo or initials. */
function Avatar({
  src,
  name = "",
  size = 28,
  ring = true,
  style
}) {
  const initials = name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
  return /*#__PURE__*/React.createElement("span", {
    style: {
      width: size,
      height: size,
      borderRadius: "var(--r-pill)",
      overflow: "hidden",
      flex: "0 0 auto",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--blue-100)",
      color: "var(--navy-800)",
      font: "var(--fw-semibold) " + Math.round(size * 0.38) + "px/1 var(--font-sans)",
      boxShadow: ring ? "0 0 0 2px var(--white)" : "none",
      ...style
    }
  }, src ? /*#__PURE__*/React.createElement("img", {
    src: src,
    alt: name,
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover"
    }
  }) : initials);
}

/** Overlapping stack of avatars with an optional +N counter. */
function AvatarGroup({
  people = [],
  size = 26,
  max = 4,
  style
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      ...style
    }
  }, shown.map((p, i) => /*#__PURE__*/React.createElement(Avatar, _extends({
    key: i
  }, typeof p === "string" ? {
    name: p
  } : p, {
    size: size,
    style: {
      marginLeft: i ? -size * 0.3 : 0
    }
  }))), rest > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: -size * 0.3,
      width: size,
      height: size,
      borderRadius: "var(--r-pill)",
      background: "var(--navy-800)",
      color: "#fff",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      font: "var(--fw-semibold) " + Math.round(size * 0.36) + "px/1 var(--font-sans)",
      boxShadow: "0 0 0 2px var(--white)"
    }
  }, "+", rest));
}
Object.assign(__ds_scope, { Avatar, AvatarGroup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/Avatar.jsx", error: String((e && e.message) || e) }); }

// components/data/DisclosureRow.jsx
try { (() => {
/** Expandable list row with a dotted separator — the left-column "Pension contributions / Devices" list. */
function DisclosureRow({
  title,
  open: openProp,
  defaultOpen = false,
  children,
  last,
  style
}) {
  const [openState, setOpen] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      borderBottom: last ? "none" : "1px dashed var(--border-dashed)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setOpen(!open),
    style: {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      padding: "14px 0",
      background: "none",
      border: "none",
      cursor: "pointer",
      font: "var(--type-body)",
      color: "var(--ink-900)",
      textAlign: "left",
      whiteSpace: "nowrap"
    }
  }, title, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: open ? "chevron-up" : "chevron-down",
    size: 16,
    color: "var(--ink-400)"
  })), open && /*#__PURE__*/React.createElement("div", {
    style: {
      paddingBottom: 14
    }
  }, children));
}
Object.assign(__ds_scope, { DisclosureRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/DisclosureRow.jsx", error: String((e && e.message) || e) }); }

// components/data/DonutTimer.jsx
try { (() => {
/** Ring gauge with a centred figure — the time tracker. Track is dashed grey, arc is solid blue. */
function DonutTimer({
  value = 0,
  max = 100,
  size = 150,
  thickness = 9,
  label,
  caption,
  style
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      width: size,
      height: size,
      ...style
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    style: {
      transform: "rotate(-90deg)"
    }
  }, /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: "var(--grey-400)",
    strokeWidth: 2,
    strokeDasharray: "1 6",
    strokeLinecap: "round"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: "var(--blue-500)",
    strokeWidth: thickness,
    strokeLinecap: "round",
    strokeDasharray: `${c * pct} ${c}`
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: Math.round(size * 0.21),
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)"
    }
  }, label), caption && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, caption)));
}
Object.assign(__ds_scope, { DonutTimer });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/DonutTimer.jsx", error: String((e && e.message) || e) }); }

// components/data/MiniBarChart.jsx
try { (() => {
/** Weekday column chart — thin rounded navy bars, one highlighted in blue with a floating value pill. */
function MiniBarChart({
  data = [],
  height = 110,
  barWidth = 8,
  highlightIndex,
  highlightLabel,
  style
}) {
  const max = Math.max(...data.map(d => d.value), 1);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: 0,
      height,
      position: "relative"
    }
  }, data.map((d, i) => {
    const on = i === highlightIndex;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        height: "100%",
        position: "relative"
      }
    }, on && highlightLabel && /*#__PURE__*/React.createElement("span", {
      style: {
        position: "absolute",
        top: -6,
        right: -6,
        background: "var(--blue-500)",
        color: "#fff",
        font: "var(--type-micro)",
        padding: "4px 9px",
        borderRadius: "var(--r-pill)",
        whiteSpace: "nowrap"
      }
    }, highlightLabel), /*#__PURE__*/React.createElement("div", {
      style: {
        width: barWidth,
        height: Math.max(d.value / max * (height - 22), 6),
        borderRadius: "var(--r-pill)",
        background: on ? "var(--blue-500)" : "var(--navy-800)",
        opacity: on ? 1 : d.muted ? .25 : 1
      }
    }));
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      marginTop: 10
    }
  }, data.map((d, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    style: {
      flex: 1,
      textAlign: "center",
      font: "var(--type-caption)",
      color: i === highlightIndex ? "var(--ink-700)" : "var(--ink-400)"
    }
  }, d.label))));
}
Object.assign(__ds_scope, { MiniBarChart });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/MiniBarChart.jsx", error: String((e && e.message) || e) }); }

// components/data/SegmentedProgress.jsx
try { (() => {
/** A row of independent labelled bars (Interviews / Hired / Project time …), each with its own share. */
function SegmentedProgress({
  segments = [],
  height = 30,
  gap = 8,
  showRemainder = true,
  style
}) {
  const total = segments.reduce((a, s) => a + (s.value || 0), 0);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap,
      ...style
    }
  }, segments.map((s, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      flex: s.value || 1,
      minWidth: 40
    }
  }, s.label && /*#__PURE__*/React.createElement("div", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-500)",
      marginBottom: 8
    }
  }, s.label), /*#__PURE__*/React.createElement("div", {
    style: {
      height,
      borderRadius: "var(--r-pill)",
      display: "flex",
      alignItems: "center",
      padding: "0 12px",
      background: s.color || (i % 2 ? "var(--navy-700)" : "var(--navy-800)"),
      color: s.textColor || "#fff",
      font: "var(--type-micro)"
    }
  }, s.caption ?? (s.value != null ? s.value + "%" : "")))), showRemainder && total < 100 && /*#__PURE__*/React.createElement("div", {
    style: {
      flex: Math.max(100 - total, 8)
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height,
      borderRadius: "var(--r-pill)",
      background: "repeating-linear-gradient(115deg,var(--grey-200) 0 6px,transparent 6px 12px)"
    }
  })));
}
Object.assign(__ds_scope, { SegmentedProgress });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/SegmentedProgress.jsx", error: String((e && e.message) || e) }); }

// components/data/StatFigure.jsx
try { (() => {
/** The oversized light-weight headline number with a small icon + label beneath. */
function StatFigure({
  value,
  label,
  icon,
  size = 56,
  align = "left",
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: align === "center" ? "center" : "flex-start",
      gap: 2,
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-extralight)",
      fontSize: size,
      lineHeight: "var(--lh-tight)",
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)"
    }
  }, value), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, icon ? typeof icon === "string" ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 13
  }) : icon : null, label));
}
Object.assign(__ds_scope, { StatFigure });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/StatFigure.jsx", error: String((e && e.message) || e) }); }

// components/forms/Checkbox.jsx
try { (() => {
/** Round check — Launchpad's completion marker is a filled blue circle, not a square box. */
function Checkbox({
  checked,
  onChange,
  label,
  size = 20,
  disabled,
  style
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? .5 : 1,
      ...style
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!checked,
    disabled: disabled,
    onChange: e => onChange && onChange(e.target.checked),
    style: {
      position: "absolute",
      opacity: 0,
      width: 0,
      height: 0
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      width: size,
      height: size,
      borderRadius: "var(--r-pill)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: checked ? "var(--blue-500)" : "transparent",
      border: "1.5px solid " + (checked ? "var(--blue-500)" : "var(--border-strong)"),
      transition: "var(--transition-control)"
    }
  }, checked && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "check",
    size: Math.round(size * 0.62),
    strokeWidth: 3,
    color: "#fff"
  })), label && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-body)",
      color: "var(--ink-700)"
    }
  }, label));
}
Object.assign(__ds_scope, { Checkbox });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Checkbox.jsx", error: String((e && e.message) || e) }); }

// components/data/TaskRow.jsx
try { (() => {
/** Row inside the navy focus panel: glyph tile, title + timestamp, round check. */
function TaskRow({
  icon = "circle",
  title,
  meta,
  done,
  onToggle,
  tone = "dark",
  style
}) {
  const dark = tone === "dark";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "10px 12px",
      background: dark ? "var(--blue-500)" : "var(--white)",
      border: dark ? "1px solid rgba(255,255,255,.12)" : "1px solid var(--border-subtle)",
      borderRadius: "var(--r-md)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 30,
      height: 30,
      borderRadius: "var(--r-sm)",
      background: dark ? "rgba(255,255,255,.18)" : "var(--blue-50)",
      color: dark ? "#fff" : "var(--blue-600)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flex: "0 0 auto"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 15
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: dark ? "#fff" : "var(--ink-900)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, title), meta && /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: dark ? "var(--text-on-dark-muted)" : "var(--ink-400)"
    }
  }, meta)), /*#__PURE__*/React.createElement(__ds_scope.Checkbox, {
    checked: done,
    onChange: onToggle,
    size: 20,
    style: {
      filter: dark && done ? "none" : undefined
    }
  }));
}
Object.assign(__ds_scope, { TaskRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/TaskRow.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Text field. Pill-shaped, hairline border, pale focus ring. */
function Input({
  label,
  icon,
  hint,
  invalid,
  size = "md",
  style,
  ...rest
}) {
  const [focus, setFocus] = React.useState(false);
  const h = size === "lg" ? "var(--control-h-lg)" : "var(--control-h-md)";
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6,
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-600)"
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      height: h,
      padding: "0 14px",
      background: "var(--white)",
      borderRadius: "var(--r-pill)",
      border: "1px solid " + (invalid ? "var(--danger-500)" : focus ? "var(--blue-400)" : "var(--border-subtle)"),
      boxShadow: focus ? "var(--focus-ring)" : "none",
      transition: "var(--transition-control)"
    }
  }, typeof icon === "string" ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 16,
    color: "var(--ink-400)"
  }) : icon, /*#__PURE__*/React.createElement("input", _extends({
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: {
      flex: 1,
      minWidth: 0,
      border: "none",
      outline: "none",
      background: "transparent",
      font: "var(--type-body)",
      color: "var(--ink-900)"
    }
  }, rest))), hint && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: invalid ? "var(--danger-500)" : "var(--ink-400)"
    }
  }, hint));
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/Select.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Native select wrapped in the Launchpad pill shell. */
function Select({
  label,
  options = [],
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6,
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-600)"
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      position: "relative",
      display: "flex",
      alignItems: "center",
      height: "var(--control-h-md)",
      padding: "0 14px",
      background: "var(--white)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--r-pill)"
    }
  }, /*#__PURE__*/React.createElement("select", _extends({
    style: {
      appearance: "none",
      border: "none",
      outline: "none",
      background: "transparent",
      font: "var(--type-body)",
      color: "var(--ink-900)",
      width: "100%",
      paddingRight: 20,
      cursor: "pointer"
    }
  }, rest), options.map(o => typeof o === "string" ? /*#__PURE__*/React.createElement("option", {
    key: o,
    value: o
  }, o) : /*#__PURE__*/React.createElement("option", {
    key: o.value,
    value: o.value
  }, o.label))), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron-down",
    size: 16,
    color: "var(--ink-400)",
    style: {
      position: "absolute",
      right: 12,
      pointerEvents: "none"
    }
  })));
}
Object.assign(__ds_scope, { Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Select.jsx", error: String((e && e.message) || e) }); }

// components/forms/Switch.jsx
try { (() => {
/** On/off toggle. Track fills brand blue when on. */
function Switch({
  checked,
  onChange,
  label,
  disabled,
  style
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? .5 : 1,
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    onClick: () => !disabled && onChange && onChange(!checked),
    style: {
      width: 40,
      height: 22,
      borderRadius: "var(--r-pill)",
      background: checked ? "var(--blue-500)" : "var(--grey-400)",
      position: "relative",
      transition: "background var(--dur-base) var(--ease-standard)",
      flex: "0 0 auto"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 3,
      left: checked ? 21 : 3,
      width: 16,
      height: 16,
      borderRadius: "var(--r-pill)",
      background: "#fff",
      boxShadow: "var(--shadow-hairline)",
      transition: "left var(--dur-base) var(--ease-standard)"
    }
  })), label && /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-body)",
      color: "var(--ink-700)"
    }
  }, label));
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Switch.jsx", error: String((e && e.message) || e) }); }

// components/navigation/PillTabs.jsx
try { (() => {
/** The dashboard's primary nav: a rounded white rail of text tabs, active tab filled navy. */
function PillTabs({
  items = [],
  value,
  onChange,
  style
}) {
  return /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 2,
      background: "var(--white)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--r-pill)",
      padding: 4,
      boxShadow: "var(--shadow-hairline)",
      ...style
    }
  }, items.map(it => {
    const key = typeof it === "string" ? it : it.value;
    const label = typeof it === "string" ? it : it.label;
    const active = key === value;
    return /*#__PURE__*/React.createElement("button", {
      key: key,
      onClick: () => onChange && onChange(key),
      style: {
        height: 30,
        padding: "0 16px",
        borderRadius: "var(--r-pill)",
        border: "none",
        cursor: "pointer",
        background: active ? "var(--navy-800)" : "transparent",
        color: active ? "#fff" : "var(--ink-600)",
        font: active ? "var(--type-label)" : "var(--type-body)",
        transition: "var(--transition-control)"
      }
    }, label);
  }));
}
Object.assign(__ds_scope, { PillTabs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/PillTabs.jsx", error: String((e && e.message) || e) }); }

// components/navigation/TopBar.jsx
try { (() => {
/** App shell header: wordmark left, PillTabs centre-right, circular utilities far right. */
function TopBar({
  brand = "Launch Pad",
  logoSrc,
  items = [],
  value,
  onChange,
  utilities,
  style
}) {
  return /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 20,
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      height: 38,
      padding: logoSrc ? "0 18px" : "0 20px",
      borderRadius: "var(--r-pill)",
      border: "1px solid var(--border-subtle)",
      background: "var(--white)",
      font: "var(--fw-semibold) var(--fs-16)/1 var(--font-brand)",
      color: "var(--ink-900)",
      letterSpacing: "var(--ls-heading)"
    }
  }, logoSrc ? /*#__PURE__*/React.createElement("img", {
    src: logoSrc,
    alt: brand,
    style: {
      height: 20,
      display: "block"
    }
  }) : brand), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.PillTabs, {
    items: items,
    value: value,
    onChange: onChange
  }), utilities || /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    icon: "settings",
    label: "Settings"
  }), /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    icon: "bell",
    label: "Notifications"
  }), /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    icon: "user",
    label: "Account"
  }))));
}
Object.assign(__ds_scope, { TopBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/TopBar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/webapp/AppShell.jsx
try { (() => {
const {
  TopBar
} = window.CrextioDesignSystem_db117b;
function AppShell({
  tab,
  onTab,
  nav,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: "100vh",
      background: "var(--surface-page)",
      padding: 26,
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 1240,
      minWidth: 1240,
      margin: "0 auto",
      background: "linear-gradient(160deg,#F4F8FD 0%,#FBFDFF 55%,#F2F7FD 100%)",
      borderRadius: "var(--r-3xl)",
      boxShadow: "var(--shadow-float)",
      padding: "var(--pad-shell)"
    }
  }, /*#__PURE__*/React.createElement(TopBar, {
    logoSrc: "../../assets/logo.png",
    items: nav,
    value: tab,
    onChange: onTab
  }), children));
}
window.AppShell = AppShell;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/webapp/AppShell.jsx", error: String((e && e.message) || e) }); }

// ui_kits/webapp/DashboardScreen.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  Card,
  IconButton,
  Badge,
  Icon,
  StatFigure,
  SegmentedProgress,
  MiniBarChart,
  DonutTimer,
  AvatarGroup,
  TaskRow,
  DisclosureRow
} = window.CrextioDesignSystem_db117b;
function CalendarBlock() {
  const days = [["Mon", "22"], ["Tue", "23"], ["Wed", "24"], ["Thu", "25"], ["Fri", "26"], ["Sat", "27"]];
  const times = ["8:00 am", "9:00 am", "10:00 am", "11:00 am"];
  return /*#__PURE__*/React.createElement(Card, {
    padding: "18px 20px 20px",
    style: {
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-500)",
      background: "var(--grey-100)",
      padding: "6px 14px",
      borderRadius: "var(--r-pill)"
    }
  }, "August"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-card-title)",
      color: "var(--ink-900)"
    }
  }, "September 2024"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-500)",
      background: "var(--grey-100)",
      padding: "6px 14px",
      borderRadius: "var(--r-pill)"
    }
  }, "October")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "62px repeat(6,1fr)",
      gap: 0
    }
  }, /*#__PURE__*/React.createElement("span", null), days.map(([d, n]) => /*#__PURE__*/React.createElement("span", {
    key: n,
    style: {
      textAlign: "center",
      paddingBottom: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, d), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--fw-medium) var(--fs-16)/1.4 var(--font-sans)",
      color: "var(--ink-700)"
    }
  }, n))), times.map((t, r) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: t
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)",
      paddingTop: 6,
      height: 54
    }
  }, t), days.map(([, n], ci) => /*#__PURE__*/React.createElement("span", {
    key: n,
    style: {
      borderTop: "1px dashed var(--border-dashed)",
      position: "relative"
    }
  }, r === 1 && ci === 1 && /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 5,
      left: 6,
      width: 216,
      height: 44,
      background: "var(--white)",
      boxShadow: "var(--shadow-raised)",
      borderRadius: "var(--r-md)",
      padding: "0 10px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      zIndex: 2,
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: "var(--ink-900)",
      whiteSpace: "nowrap"
    }
  }, "Weekly Team Sync"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--ink-400)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, "Discuss progress on projects")), /*#__PURE__*/React.createElement(AvatarGroup, {
    people: ["Alex Chen", "Mia Reyes", "Tom Ito"],
    size: 24,
    max: 3
  })), r === 3 && ci === 3 && /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 5,
      left: 4,
      width: 216,
      height: 44,
      background: "var(--blue-500)",
      borderRadius: "var(--r-md)",
      padding: "0 10px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      zIndex: 2,
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: "#fff",
      whiteSpace: "nowrap"
    }
  }, "Onboarding Session"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "rgba(255,255,255,.72)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, "Introduction for new hires")), /*#__PURE__*/React.createElement(AvatarGroup, {
    people: ["Ada Vale", "Sam Ng"],
    size: 24,
    max: 2
  }))))))));
}
function DashboardScreen({
  data
}) {
  const [tasks, setTasks] = React.useState(data.ONBOARDING);
  const [running, setRunning] = React.useState(false);
  const toggle = i => setTasks(t => t.map((x, j) => j === i ? {
    ...x,
    done: !x.done
  } : x));
  const doneCount = tasks.filter(t => t.done).length;
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 44,
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)",
      margin: "26px 0 22px"
    }
  }, "Welcome in, Nixtio"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: 34,
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(SegmentedProgress, {
    segments: data.ALLOCATION
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: 8,
      paddingBottom: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-500)",
      marginBottom: 12
    }
  }, "Output"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      height: 30,
      padding: "0 18px",
      borderRadius: "var(--r-pill)",
      border: "1px solid var(--border-strong)",
      font: "var(--type-micro)",
      color: "var(--ink-600)"
    }
  }, "65%")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 30
    }
  }, /*#__PURE__*/React.createElement(StatFigure, {
    value: "92",
    label: "Employee",
    icon: "users"
  }), /*#__PURE__*/React.createElement(StatFigure, {
    value: "75",
    label: "Hirings",
    icon: "user-plus"
  }), /*#__PURE__*/React.createElement(StatFigure, {
    value: "315",
    label: "Projects",
    icon: "folder"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gridTemplateRows: "230px auto",
      gap: "var(--gap-card)",
      alignItems: "start"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    padding: 0,
    style: {
      gridColumn: 1,
      gridRow: 1,
      overflow: "hidden",
      position: "relative",
      height: 230,
      background: "linear-gradient(180deg,#BFDCEB 0%,#A9CFE4 100%)"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "../../assets/imagery/profile-portrait.png",
    alt: "Alex Chen",
    style: {
      position: "absolute",
      top: 0,
      left: "50%",
      transform: "translateX(-50%)",
      height: "100%",
      objectFit: "cover"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: "auto 0 0 0",
      padding: 16,
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      background: "linear-gradient(180deg,rgba(20,50,96,0) 0%,rgba(20,50,96,.55) 100%)"
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--fw-semibold) var(--fs-18)/1.2 var(--font-sans)",
      color: "#fff",
      whiteSpace: "nowrap"
    }
  }, "Alex Chen"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "rgba(255,255,255,.75)",
      whiteSpace: "nowrap"
    }
  }, "UI/UX Designer")), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      height: 30,
      padding: "0 14px",
      borderRadius: "var(--r-pill)",
      border: "1px solid rgba(255,255,255,.55)",
      color: "#fff",
      font: "var(--type-label)"
    }
  }, "$1,500"))), /*#__PURE__*/React.createElement(Card, {
    title: "Progress",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "arrow-up-right",
      tone: "bare",
      size: 30
    }),
    style: {
      gridColumn: 2,
      gridRow: 1,
      height: "100%"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 34,
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)"
    }
  }, "6.1 h"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Work Time", /*#__PURE__*/React.createElement("br", null), "this week")), /*#__PURE__*/React.createElement(MiniBarChart, {
    data: data.WEEK,
    highlightIndex: 5,
    highlightLabel: "5h 23m",
    height: 74,
    style: {
      marginTop: 8
    }
  })), /*#__PURE__*/React.createElement(Card, {
    title: "Time tracker",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "arrow-up-right",
      tone: "bare",
      size: 30
    }),
    style: {
      gridColumn: 3,
      gridRow: 1,
      height: 230
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(DonutTimer, {
    value: 62,
    label: "03:45",
    caption: "Work Time",
    size: 116
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center",
      width: "100%",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: running ? "pause" : "play",
    label: "Toggle timer",
    size: 36,
    onClick: () => setRunning(!running)
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "rotate-ccw",
    tone: "primary",
    label: "Reset",
    size: 36
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: 4,
      gridRow: "1 / span 2",
      display: "flex",
      flexDirection: "column",
      gap: "var(--gap-card)"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    style: {
      height: 230,
      flex: "0 0 auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-card-title)",
      color: "var(--ink-900)"
    }
  }, "Onboarding"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 26,
      color: "var(--ink-900)"
    }
  }, "42%")), /*#__PURE__*/React.createElement(SegmentedProgress, {
    height: 28,
    gap: 6,
    showRemainder: false,
    segments: [{
      label: "42%",
      value: 42,
      color: "var(--blue-500)",
      caption: "Task"
    }, {
      label: "25%",
      value: 25,
      color: "var(--navy-800)",
      caption: ""
    }, {
      label: "0%",
      value: 20,
      color: "var(--grey-400)",
      caption: ""
    }]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 16,
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, doneCount, " of ", tasks.length, " onboarding tasks complete")), /*#__PURE__*/React.createElement(Card, {
    tone: "panel",
    padding: "18px"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-card-title)",
      color: "#fff"
    }
  }, "Onboarding Task"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 24,
      color: "#fff"
    }
  }, doneCount, "/8")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, tasks.map((t, i) => /*#__PURE__*/React.createElement(TaskRow, _extends({
    key: t.title
  }, t, {
    onToggle: () => toggle(i)
  })))))), /*#__PURE__*/React.createElement(Card, {
    padding: "4px 20px",
    style: {
      gridColumn: 1,
      gridRow: 2
    }
  }, /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Pension contributions"
  }), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Devices",
    defaultOpen: true
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 34,
      height: 34,
      borderRadius: "var(--r-sm)",
      background: "var(--blue-50)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      color: "var(--blue-600)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "laptop",
    size: 17
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: "var(--ink-900)",
      whiteSpace: "nowrap"
    }
  }, "MacBook Air"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Version M1")), /*#__PURE__*/React.createElement(IconButton, {
    icon: "more-vertical",
    tone: "bare",
    size: 28,
    label: "Device options"
  }))), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Compensation Summary"
  }), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Employee Benefits",
    last: true
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: "2 / span 2",
      gridRow: 2
    }
  }, /*#__PURE__*/React.createElement(CalendarBlock, null))));
}
window.DashboardScreen = DashboardScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/webapp/DashboardScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/webapp/PipelineScreen.jsx
try { (() => {
const {
  Card,
  Badge,
  Chip,
  Button,
  IconButton,
  Icon,
  Input,
  Avatar,
  StatFigure
} = window.CrextioDesignSystem_db117b;
function DealCard({
  deal,
  onOpen
}) {
  const [hover, setHover] = React.useState(false);
  return /*#__PURE__*/React.createElement("div", {
    onClick: onOpen,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      background: "var(--white)",
      borderRadius: "var(--r-lg)",
      padding: 14,
      cursor: "pointer",
      border: "1px solid " + (hover ? "var(--blue-200)" : "rgba(20,46,86,.05)"),
      boxShadow: hover ? "var(--shadow-raised)" : "var(--shadow-card)",
      transition: "var(--transition-control)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-900)"
    }
  }, deal.name), deal.hot && /*#__PURE__*/React.createElement(Badge, {
    tone: "blue"
  }, "Hot")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 26,
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)",
      margin: "8px 0 10px"
    }
  }, deal.value), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      paddingTop: 10,
      borderTop: "1px dashed var(--border-dashed)"
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    name: deal.owner,
    size: 24
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, deal.due), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      font: "var(--type-caption)",
      color: "var(--ink-500)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check-square",
    size: 13
  }), deal.tasks)));
}
function PipelineScreen({
  data,
  onOpenProject
}) {
  const [filter, setFilter] = React.useState("This quarter");
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 20,
      margin: "26px 0 22px"
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 44,
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)"
    }
  }, "Sales pipeline"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 26
    }
  }, /*#__PURE__*/React.createElement(StatFigure, {
    value: "$320k",
    label: "Open value",
    icon: "trending-up",
    size: 40
  }), /*#__PURE__*/React.createElement(StatFigure, {
    value: "6",
    label: "Active deals",
    icon: "briefcase",
    size: 40
  }), /*#__PURE__*/React.createElement(StatFigure, {
    value: "48%",
    label: "Win rate",
    icon: "target",
    size: 40
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(Input, {
    icon: "search",
    placeholder: "Search deals",
    style: {
      width: 240
    }
  }), ["This quarter", "This month", "All time"].map(c => /*#__PURE__*/React.createElement(Chip, {
    key: c,
    selected: filter === c,
    onClick: () => setFilter(c)
  }, c)), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "sliders-horizontal",
    label: "Filters"
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "plus",
      size: 16
    })
  }, "New deal")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: "var(--gap-card)",
      alignItems: "start"
    }
  }, data.DEALS.map(col => /*#__PURE__*/React.createElement(Card, {
    key: col.stage,
    tone: "sunken",
    padding: 12
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      padding: "0 2px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-label)",
      color: "var(--ink-700)"
    }
  }, col.stage), /*#__PURE__*/React.createElement(Badge, {
    tone: col.stage === "Closed won" ? "navy" : "neutral"
  }, col.items.length)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, col.items.map(deal => /*#__PURE__*/React.createElement(DealCard, {
    key: deal.name,
    deal: deal,
    onOpen: onOpenProject
  })), /*#__PURE__*/React.createElement("button", {
    onClick: onOpenProject,
    style: {
      height: 40,
      borderRadius: "var(--r-lg)",
      border: "1px dashed var(--border-strong)",
      background: "transparent",
      color: "var(--ink-400)",
      font: "var(--type-label)",
      cursor: "pointer"
    }
  }, "+ Add deal"))))));
}
window.PipelineScreen = PipelineScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/webapp/PipelineScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/webapp/ProjectScreen.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  Card,
  Badge,
  Button,
  IconButton,
  Icon,
  Switch,
  Select,
  DonutTimer,
  MiniBarChart,
  TaskRow,
  AvatarGroup,
  StatFigure,
  DisclosureRow,
  SegmentedProgress
} = window.CrextioDesignSystem_db117b;
function ProjectScreen({
  data,
  onBack
}) {
  const [tasks, setTasks] = React.useState(data.PROJECT_TASKS);
  const toggle = i => setTasks(t => t.map((x, j) => j === i ? {
    ...x,
    done: !x.done
  } : x));
  const done = tasks.filter(t => t.done).length;
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      margin: "26px 0 6px"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "arrow-left",
    tone: "bare",
    size: 30,
    label: "Back",
    onClick: onBack
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Pipeline / Negotiation")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 20,
      marginBottom: 22
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 44,
      letterSpacing: "var(--ls-display)",
      color: "var(--ink-900)"
    }
  }, "Orbit CRM add-on"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(AvatarGroup, {
    people: ["Alex Chen", "Mia Reyes", "Tom Ito", "Ada Vale"],
    size: 30,
    max: 3
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: /*#__PURE__*/React.createElement(Icon, {
      name: "share-2",
      size: 16
    })
  }, "Share"), /*#__PURE__*/React.createElement(Button, {
    variant: "primary"
  }, "Mark as won"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: "var(--gap-card)",
      alignItems: "start"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    style: {
      gridColumn: "span 2"
    },
    title: "Delivery progress",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "arrow-up-right",
      tone: "bare",
      size: 30
    })
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 30,
      alignItems: "flex-end"
    }
  }, /*#__PURE__*/React.createElement(StatFigure, {
    value: `${Math.round(done / tasks.length * 100)}%`,
    label: "Complete",
    icon: "check-circle",
    size: 44
  }), /*#__PURE__*/React.createElement(MiniBarChart, {
    data: data.WEEK,
    highlightIndex: 4,
    highlightLabel: "8h 10m",
    height: 92,
    style: {
      flex: 1
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 18
    }
  }, /*#__PURE__*/React.createElement(SegmentedProgress, {
    height: 26,
    showRemainder: true,
    segments: [{
      label: "Design",
      value: 30,
      color: "var(--navy-800)"
    }, {
      label: "Build",
      value: 40,
      color: "var(--navy-600)"
    }, {
      label: "QA",
      value: 15,
      color: "var(--blue-500)"
    }]
  }))), /*#__PURE__*/React.createElement(Card, {
    title: "Tracked today"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(DonutTimer, {
    value: 48,
    label: "02:12",
    caption: "of 4h 30m",
    size: 116
  }))), /*#__PURE__*/React.createElement(Card, {
    padding: "4px 20px"
  }, /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Deal value",
    defaultOpen: true
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 30,
      color: "var(--ink-900)"
    }
  }, "$54,750"), /*#__PURE__*/React.createElement("div", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Annual, billed quarterly")), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Contacts"
  }), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Documents"
  }), /*#__PURE__*/React.createElement(DisclosureRow, {
    title: "Activity log",
    last: true
  })), /*#__PURE__*/React.createElement(Card, {
    tone: "panel",
    padding: "18px",
    style: {
      gridColumn: "span 2"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-card-title)",
      color: "#fff"
    }
  }, "Milestones"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-display)",
      fontWeight: "var(--fw-light)",
      fontSize: 24,
      color: "#fff"
    }
  }, done, "/", tasks.length)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8
    }
  }, tasks.map((t, i) => /*#__PURE__*/React.createElement(TaskRow, _extends({
    key: t.title
  }, t, {
    onToggle: () => toggle(i)
  }))))), /*#__PURE__*/React.createElement(Card, {
    title: "Settings",
    style: {
      gridColumn: "span 2"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      paddingBottom: 14,
      borderBottom: "1px dashed var(--border-dashed)"
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: "var(--ink-900)"
    }
  }, "Notify the team on stage change"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Sends a digest to all four collaborators")), /*#__PURE__*/React.createElement(Switch, {
    checked: true,
    onChange: () => {}
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 20
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-label)",
      color: "var(--ink-900)"
    }
  }, "Forecast category"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--ink-400)"
    }
  }, "Drives the pipeline roll-up")), /*#__PURE__*/React.createElement(Select, {
    options: ["Commit", "Best case", "Pipeline"],
    style: {
      width: 180
    }
  }))))));
}
window.ProjectScreen = ProjectScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/webapp/ProjectScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/webapp/data.js
try { (() => {
(() => {
  const NAV = ["Dashboard", "People", "Hiring", "Devices", "Apps", "Salary", "Calendar", "Reviews"];
  const ALLOCATION = [{
    label: "Interviews",
    value: 25,
    color: "var(--navy-800)"
  }, {
    label: "Hired",
    value: 30,
    color: "var(--navy-700)"
  }, {
    label: "Project time",
    value: 45,
    color: "var(--navy-600)"
  }, {
    label: "",
    value: 65,
    color: "var(--blue-500)",
    caption: "65%"
  }];
  const WEEK = [{
    label: "S",
    value: 2,
    muted: true
  }, {
    label: "M",
    value: 7
  }, {
    label: "T",
    value: 6
  }, {
    label: "W",
    value: 5
  }, {
    label: "T",
    value: 8
  }, {
    label: "F",
    value: 9
  }, {
    label: "S",
    value: 1.5,
    muted: true
  }];
  const ONBOARDING = [{
    icon: "monitor",
    title: "Client Meeting",
    meta: "Sep 13, 08:20",
    done: true
  }, {
    icon: "zap",
    title: "Design Review",
    meta: "Sep 13, 10:30",
    done: true
  }, {
    icon: "layers",
    title: "Project Update",
    meta: "Sep 13, 13:00",
    done: true
  }, {
    icon: "link",
    title: "Discuss Q3 Goals",
    meta: "Sep 13, 14:45",
    done: true
  }, {
    icon: "link",
    title: "HR Policy Review",
    meta: "Sep 13, 16:30",
    done: true
  }];
  const DEALS = [{
    stage: "Discovery",
    items: [{
      name: "Northwind rollout",
      value: "$42,000",
      owner: "Alex Chen",
      due: "Sep 20",
      tasks: "2/9"
    }, {
      name: "Bluepeak retainer",
      value: "$18,500",
      owner: "Mia Reyes",
      due: "Sep 24",
      tasks: "1/6"
    }]
  }, {
    stage: "Proposal",
    items: [{
      name: "Kestrel platform",
      value: "$96,000",
      owner: "Tom Ito",
      due: "Sep 18",
      tasks: "5/8"
    }, {
      name: "Halden migration",
      value: "$31,200",
      owner: "Ada Vale",
      due: "Oct 02",
      tasks: "3/7"
    }]
  }, {
    stage: "Negotiation",
    items: [{
      name: "Orbit CRM add-on",
      value: "$54,750",
      owner: "Alex Chen",
      due: "Sep 15",
      tasks: "7/8",
      hot: true
    }]
  }, {
    stage: "Closed won",
    items: [{
      name: "Sable analytics",
      value: "$77,400",
      owner: "Sam Ng",
      due: "Sep 09",
      tasks: "8/8"
    }]
  }];
  const PROJECT_TASKS = [{
    icon: "monitor",
    title: "Kickoff workshop",
    meta: "Sep 02, 09:00",
    done: true
  }, {
    icon: "layers",
    title: "Information architecture",
    meta: "Sep 06, 11:00",
    done: true
  }, {
    icon: "zap",
    title: "Design review round 2",
    meta: "Sep 13, 10:30",
    done: false
  }, {
    icon: "link",
    title: "API contract sign-off",
    meta: "Sep 18, 15:00",
    done: false
  }, {
    icon: "folder",
    title: "Pilot handover",
    meta: "Sep 27, 12:00",
    done: false
  }];
  window.KITDATA = {
    NAV,
    ALLOCATION,
    WEEK,
    ONBOARDING,
    DEALS,
    PROJECT_TASKS
  };
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/webapp/data.js", error: String((e && e.message) || e) }); }

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Card = __ds_scope.Card;

__ds_ns.Chip = __ds_scope.Chip;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.Avatar = __ds_scope.Avatar;

__ds_ns.AvatarGroup = __ds_scope.AvatarGroup;

__ds_ns.DisclosureRow = __ds_scope.DisclosureRow;

__ds_ns.DonutTimer = __ds_scope.DonutTimer;

__ds_ns.MiniBarChart = __ds_scope.MiniBarChart;

__ds_ns.SegmentedProgress = __ds_scope.SegmentedProgress;

__ds_ns.StatFigure = __ds_scope.StatFigure;

__ds_ns.TaskRow = __ds_scope.TaskRow;

__ds_ns.Checkbox = __ds_scope.Checkbox;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.PillTabs = __ds_scope.PillTabs;

__ds_ns.TopBar = __ds_scope.TopBar;

})();
