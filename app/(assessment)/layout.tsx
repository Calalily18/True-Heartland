import Image from "next/image";
import Link from "next/link";
import { Barlow_Condensed, Montserrat } from "next/font/google";
import "./assessment.css";

// Brand book type (docx v4, Section 7): Barlow Condensed for headlines, Montserrat for body text.
const display = Barlow_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Montserrat({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export default function AssessmentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`ra ${display.variable} ${body.variable}`}>
      <header className="site">
        <div className="wrap">
          <Link href="/" aria-label="True Heartland Consulting, start of the assessment">
            <Image
              className="logo"
              src="/brand/logo-horizontal-transparent.webp"
              alt="True Heartland Consulting"
              width={798}
              height={329}
              priority
            />
          </Link>
        </div>
      </header>
      <main>
        <div className="wrap">{children}</div>
      </main>
      <footer>
        <div className="wrap">
          True Heartland Consulting, LLC. This tool gives a directional read, not a formal valuation or appraisal.
        </div>
      </footer>
    </div>
  );
}
