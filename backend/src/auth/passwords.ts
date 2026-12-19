import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { fail } from '../common/fail';

export const hashSecret = (secret: string) => argon2.hash(secret, { type: argon2.argon2id });
const dummy = hashSecret('kullanici-yoksa-da-ayni-sure');
/** Kayıt yoksa bile aynı süre harcanır (kullanıcı adı tahmini engeli). */
export const verifySecret = async (secret: string, hash: string | null | undefined) =>
  (await argon2.verify(hash || (await dummy), secret)) && !!hash;

export const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
export const newRecoveryCode = () => randomBytes(10).toString('hex').toUpperCase().match(/.{4}/g)!.join('-');

const COMMON = ['parola', 'password', 'sifre', 'şifre', 'qwerty', '123456', 'admin', 'mestar', 'simit', 'iloveyou', 'galatasaray', 'fenerbahce', 'besiktas'];

/** Tahmini kolay parolayı reddeder: kullanıcı adını içeren, çok az çeşitli ya da yaygın sözcüklerden ibaret. */
export function assertStrong(password: string, username: string) {
  const lower = password.toLocaleLowerCase('tr');
  const rest = COMMON.reduce((s, word) => s.split(word).join(''), lower);
  if (/^\d+$/.test(lower) || new Set(lower).size < 6 || rest.length < 5 || (username.length >= 3 && lower.includes(username)))
    throw fail(400, 'Parola tahmin edilmesi kolay. Kullanıcı adını ve yaygın sözcükleri kullanmayın.');
}
