// CSS/SVG illustration of the product idea: Teacher -> Parent -> Student -> Progress.
export default function WorkflowArt({ className }: { className?: string }) {
  const node = (cx: number, label: string, fill: string) => (
    <g>
      <circle cx={cx} cy={70} r={30} fill={fill} />
      <text x={cx} y={75} textAnchor="middle" fontSize="13" fontWeight="700" fill="#141a33">{label}</text>
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 460 170" role="img" aria-label="Workflow: teacher assigns, parent plans, student completes, everyone sees progress">
      <path d="M62 70 H168 M178 70 H284 M294 70 H388" stroke="rgba(255,255,255,.55)" strokeWidth="2.5" strokeDasharray="5 6" fill="none" />
      {node(60, 'Teacher', '#C7D2FE')}
      {node(176, 'Parent', '#DDD6FE')}
      {node(292, 'Student', '#99F6E4')}
      <g>
        <circle cx={400} cy={70} r={30} fill="none" stroke="#99F6E4" strokeWidth="6" strokeDasharray="130 60" strokeLinecap="round" transform="rotate(-90 400 70)" />
        <path d="M388 70l8 8 16-17" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g fill="rgba(255,255,255,.85)" fontSize="11.5" textAnchor="middle">
        <text x={60} y={124}>assigns</text>
        <text x={176} y={124}>plans batches</text>
        <text x={292} y={124}>completes</text>
        <text x={400} y={124}>everyone sees</text>
        <text x={400} y={140}>progress</text>
      </g>
    </svg>
  );
}
