export function FolhaDeco({ className = 'folha-deco' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 260 300" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M130 290 C128 200 126 120 134 20" stroke="var(--moss)" strokeWidth="3" />
        {[0, 1, 2, 3, 4].map((i) => (<g key={i}>
          <path d={`M${131 - i * 0.6} ${250 - i * 48} C ${80 - i * 4} ${236 - i * 48} ${44 + i * 6} ${220 - i * 48} ${30 + i * 8} ${196 - i * 48} C ${80} ${196 - i * 48} ${112} ${216 - i * 48} ${131} ${250 - i * 48} Z`} fill="var(--leaf)" stroke="var(--moss)" strokeWidth="2" opacity=".9" />
          <path d={`M${133 + i * .5} ${232 - i * 48} C ${170} ${216 - i * 48} ${200 - i * 6} ${196 - i * 48} ${214 - i * 6} ${172 - i * 48} C ${170} ${176 - i * 48} ${146} ${200 - i * 48} ${133} ${232 - i * 48} Z`} fill="var(--mauve)" stroke="var(--mauve-deep)" strokeWidth="2" opacity=".85" />
        </g>))}
      </g>
    </svg>
  )
}
