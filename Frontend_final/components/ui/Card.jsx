/** White rounded surface used for dashboard panels. */
export default function Card({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag
      className={`bg-white rounded-[16px] border border-[#E6E8F2] shadow-[0_1px_2px_rgba(27,29,74,0.04)] ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
