import { Button, Input } from '../ui';
import s from './Profile.module.css';

const cast = {
  orbit: ['Άστρο', '#164f83', '#89f6ff'],
  noir: ['Ντετέκτιβ', '#65304d', '#ffcd88'],
  luna: ['Γάτα του φεγγαριού', '#49247f', '#d6aeff'],
  ember: ['Φλόγα', '#8d242f', '#ffbe49'],
  boo: ['Φαντασματάκι', '#154849', '#bbfff1'],
  panda: ['Πάντα', '#136865', '#fff6e6'],
  wizard: ['Μάγος', '#33205d', '#ffcbad'],
  bunny: ['Λαγουδάκι', '#943c68', '#ffe4f2'],
  pirate: ['Πειρατής', '#104561', '#f7b47c'],
  alien: ['Εξωγήινος', '#302679', '#a8f466'],
  popcorn: ['Ποπ κορν', '#861f37', '#fff0ad'],
  rex: ['Δράκος', '#264e2e', '#b6ec73'],
};
export const initial = { firstName: '', lastName: '', nickname: '', avatar: 'orbit' };
export type Details = typeof initial;

export function Portrait({ id }: { id: string }) {
  const [, bg, skin] = cast[id as keyof typeof cast] || cast.orbit;
  return (
    <svg className={s.portrait} viewBox="0 0 64 64" aria-hidden style={{ background: bg }}>
      <path d="M8 16h6m-3-3v6m40 0h6m-3-3v6M6 48h4m-2-2v4" stroke="white" opacity=".7" />
      <circle cx="32" cy="72" r="26" fill="#101426" />
      <g className={s.actor} fill={skin}>
        {id === 'panda' && (
          <g fill="#19182c">
            <circle cx="15" cy="21" r="10" />
            <circle cx="49" cy="21" r="10" />
          </g>
        )}
        {id === 'bunny' && (
          <g>
            {[22, 42].map((x) => (
              <g key={x} transform={'rotate(' + (x - 32) + ' ' + x + ' 21)'}>
                <ellipse cx={x} cy="15" rx="7" ry="15" />
                <ellipse cx={x} cy="15" rx="3" ry="10" fill="#ff91b4" />
              </g>
            ))}
          </g>
        )}
        {id === 'alien' && (
          <g stroke={skin} strokeWidth="3">
            <path d="M24 24L15 10M40 24L49 10" />
            <circle cx="15" cy="10" r="4" fill="#ffff89" />
            <circle cx="49" cy="10" r="4" fill="#ffff89" />
          </g>
        )}
        {id === 'pirate' && <path d="M43 22Q61 11 61 34L49 29L56 43L43 34" fill="#ed364a" />}
        {id === 'luna' && <path d="M11 33L10 8L32 23L54 8L53 33Z" />}
        {id === 'rex' && <path d="M12 30L7 13L23 21L32 5L41 21L57 13L52 30" fill="#ffd789" />}
        {id === 'orbit' && (
          <g stroke={skin} strokeWidth="3">
            <path d="M32 20V9" />
            <circle cx="32" cy="8" r="3" fill="white" />
            <rect x="7" y="31" width="50" height="9" rx="4" />
          </g>
        )}
        {id === 'ember' && (
          <path
            d="M14 42Q5 28 22 17L21 26Q33 18 29 3Q44 10 43 23L50 16Q59 35 48 43"
            fill="#ff7838"
          />
        )}
        {id === 'boo' ? (
          <path d="M12 55V34a20 20 0 0 1 40 0v21l-10-6-10 6-10-6Z" />
        ) : (
          <rect x="11" y="17" width="42" height="35" rx={id === 'orbit' ? 10 : 18} />
        )}
        {id === 'noir' && (
          <path d="M5 26L16 21L20 7L32 11L43 7L48 21L59 26Z" fill="#25182b" stroke="#f8b37c" />
        )}
        {id === 'orbit' && <rect x="15" y="25" width="34" height="17" rx="8" fill="#092238" />}
        {id === 'panda' && (
          <g fill="#292638">
            <ellipse cx="22" cy="34" rx="8" ry="9" />
            <ellipse cx="42" cy="34" rx="8" ry="9" />
            <ellipse cx="32" cy="41" rx="3" ry="2" />
          </g>
        )}
        {id === 'wizard' && (
          <g>
            <path d="M6 25L16 20L30 3L47 10L37 11L48 20L58 25Z" fill="#7950dd" stroke="#ad95ff" />
            <path d="M30 11l2 4 5 1-5 2-2 4-2-4-5-2 5-1Z" fill="#fff485" />
            <path d="M20 48Q32 53 44 48L32 62Z" fill="#fff" />
          </g>
        )}
        {id === 'pirate' && <path d="M11 26Q15 5 32 9Q50 7 53 26Z" fill="#ed364a" />}
        {id === 'popcorn' && (
          <g>
            {[16, 24, 32, 40, 48].map((x, i) => (
              <circle key={x} cx={x} cy={[22, 16, 19, 15, 22][i]} r="8" stroke="#ffc765" />
            ))}
            <path d="M14 48H50L46 66H18Z" fill="#ff4156" />
            <path d="M22 49L24 63M32 49V64M42 49L40 63" stroke="white" strokeWidth="5" />
          </g>
        )}
        {id === 'alien' && <ellipse cx="32" cy="24" rx="4" ry="3" fill="#302679" />}
        <g
          className={s.eyes}
          fill={id === 'orbit' ? '#65ffff' : id === 'panda' ? 'white' : '#151529'}
        >
          <ellipse cx="24" cy="34" rx="3" ry="4" />
          <ellipse cx="40" cy="34" rx="3" ry="4" />
        </g>
        {id === 'pirate' && (
          <g fill="#171629">
            <path d="M12 27L51 36" stroke="#171629" strokeWidth="3" />
            <circle cx="40" cy="34" r="7" />
            <circle cx="52" cy="42" r="4" fill="none" stroke="#ffd854" strokeWidth="2" />
          </g>
        )}
        <path
          d="M28 44q4 4 8 0"
          fill="none"
          stroke="#211934"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M17 41h4m22 0h4" stroke="#ff737f" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function ProfileFields({
  value,
  change,
  field,
}: {
  field?: keyof Details;
  value: Details;
  change: (v: Details) => void;
}) {
  return (
    <div className={s.fields}>
      {(
        [
          ['firstName', 'Όνομα', 'given-name'],
          ['lastName', 'Επώνυμο', 'family-name'],
          ['nickname', 'Nickname', 'nickname'],
        ] as const
      )
        .filter(([key]) => !field || key === field)
        .map(([key, title, auto]) => (
          <label key={key}>
            {title}
            <Input
              autoComplete={auto}
              maxLength={key === 'nickname' ? 30 : 60}
              value={value[key]}
              onChange={(e) => change({ ...value, [key]: e.target.value })}
            />
          </label>
        ))}
      {(!field || field === 'avatar') && (
        <div role="group" aria-label="Εικόνα προφίλ" className={s.cast}>
          {Object.entries(cast).map(([id, [title]]) => (
            <Button
              type="button"
              key={id}
              title={title}
              aria-label={title}
              aria-pressed={id === value.avatar}
              onClick={() => change({ ...value, avatar: id })}
            >
              <Portrait id={id} />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
