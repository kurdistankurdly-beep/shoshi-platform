/** Each screen fades in, with its blocks one after the other. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in app-stagger">{children}</div>;
}
