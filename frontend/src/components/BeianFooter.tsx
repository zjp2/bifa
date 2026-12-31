/** 网站底部备案信息：ICP 备案号必须链接到工信部备案官网 */
export default function BeianFooter({ className = '' }: { className?: string }) {
  return (
    <footer
      className={`site-beian py-3 text-center font-cn text-[11px] leading-relaxed text-ink-faded ${className}`}
    >
      <a
        href="https://beian.miit.gov.cn/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-2 transition-colors hover:text-accent hover:underline"
      >
        吉ICP备2026015284号-1
      </a>
    </footer>
  )
}
