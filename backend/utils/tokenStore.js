const revocados = new Map();

const revocar = (jti, exp) => {
  if (!jti) return;
  revocados.set(jti, exp || Math.floor(Date.now() / 1000) + 7200);
};

const estaRevocado = (jti) => {
  if (!jti) return false;
  const exp = revocados.get(jti);
  if (!exp) return false;
  if (exp * 1000 < Date.now()) {
    revocados.delete(jti);
    return false;
  }
  return true;
};

const limpiarExpirados = () => {
  const ahora = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revocados) {
    if (exp < ahora) revocados.delete(jti);
  }
};

module.exports = { revocar, estaRevocado, limpiarExpirados };
