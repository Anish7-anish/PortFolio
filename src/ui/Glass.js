import React, { useCallback } from "react";

/** Frosted panel whose highlight follows the pointer. Never nest one in another. */
const Glass = React.forwardRef(function Glass({ as: Tag = "div", className = "", ...rest }, ref) {
  const onPointerMove = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - box.left}px`);
    el.style.setProperty("--my", `${event.clientY - box.top}px`);
    el.dataset.lit = "true";
  }, []);
  const onPointerLeave = useCallback((event) => {
    event.currentTarget.dataset.lit = "false";
  }, []);
  return (
    <Tag
      ref={ref}
      className={`glass ${className}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      {...rest}
    />
  );
});

export default Glass;
