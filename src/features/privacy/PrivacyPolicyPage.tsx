import { Link } from 'react-router-dom';
import { PRIVACY_POLICY } from '@tasmate/core';
import { ScreenHeader } from '../../components/ui/ScreenHeader';

/** プライバシーポリシー画面。設定画面から遷移して全文を表示する */
export function PrivacyPolicyPage() {
  return (
    <div className="game-container legal-page">
      <ScreenHeader
        title={PRIVACY_POLICY.title}
        subtitle={`最終更新日：${PRIVACY_POLICY.lastUpdated}`}
      />

      <article className="card legal-content">
        {PRIVACY_POLICY.intro.map((paragraph) => (
          <p key={paragraph} className="legal-intro">
            {paragraph}
          </p>
        ))}

        {PRIVACY_POLICY.sections.map((section) => (
          <section key={section.heading} className="legal-section">
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.bullets !== undefined && (
              <ul>
                {section.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>

      <div className="legal-actions">
        <Link to="/settings" className="btn btn--secondary">
          設定に戻る
        </Link>
      </div>
    </div>
  );
}
