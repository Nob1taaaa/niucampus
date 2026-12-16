import Art from "@/components/Art";
import { useLocation } from "react-router-dom";
import { ReactNode } from "react";

interface PageHeaderProps {
  art?: string;
  icon: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}

const PageHeader = ({ title, subtitle, children, art }: PageHeaderProps) => {
  const path = useLocation().pathname.slice(1);
  return <section className="section-cover mb-5">
    <div className="flex items-center justify-between gap-3">
      <div>
        <h1 className="text-[clamp(1.45rem,7vw,2.5rem)] leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-2 max-w-lg text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <Art name={art || path} className="w-[38%] max-w-48" />
    </div>
    {children && <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>}
  </section>;
};
export default PageHeader;
