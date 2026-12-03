import { PASSWORD_RULE, unmetPasswordRules } from '../../services/passwordPolicy';

export function PasswordRequirements({ value }: { value: string }) {
  const missing = unmetPasswordRules(value);
  return <div id="password-rules" className="my-2 text-xs leading-relaxed text-gray-600">
    <p>{PASSWORD_RULE}</p>
    <p aria-live="polite">{value && (missing.length ? 'Still needed: ' + missing.join(', ') + '.' : 'All requirements met.')}</p>
  </div>;
}
