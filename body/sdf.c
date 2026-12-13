// Evalúa la forma del cuerpo (distancia con signo) en una grilla 3D.
// Uso: sdf prims.bin x0 y0 z0 paso nx ny nz salida.f32 salida.u16
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

typedef struct { float v[29]; } Prim;
static inline float smin(float a, float b, float k) {
  float h = fmaxf(k - fabsf(a - b), 0.f) / k;
  return fminf(a, b) - h * h * k * .25f;
}
static inline float dot3(const float *a, const float *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

// Tronco: secciones (s = altura desde la cadera, adelante, atrás, ancho) con forma de superelipse
static const float TS[][4] = {{-10,3.5f,6.5f,10},{-6,6.5f,9.2f,14.2f},{-2,7.6f,9.6f,15.0f},{2,8.0f,9.2f,15.0f},{8,8.5f,8.4f,14.4f},
  {14,8.8f,7.9f,14.0f},{20,9.0f,8.3f,14.4f},{26,9.8f,9.0f,15.4f},{32,10.8f,9.4f,16.6f},{38,11.0f,9.5f,17.2f},{43,10.0f,9.0f,16.6f},
  {47,8.2f,7.8f,14.2f},{51,6.0f,6.2f,10.0f},{54,4.8f,5.0f,6.6f},{56,4.4f,4.6f,5.8f}};
#define NTS (int)(sizeof(TS) / sizeof(TS[0]))
static float crm(float p0, float p1, float p2, float p3, float t) {
  float t2 = t * t, t3 = t2 * t;
  return .5f * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
static float torso(const float *p) {
  float s = p[1] - 86.f, sc = fminf(fmaxf(s, TS[0][0]), TS[NTS - 1][0]);
  int i = 0; while (i < NTS - 2 && sc > TS[i + 1][0]) i++;
  float t = (sc - TS[i][0]) / (TS[i + 1][0] - TS[i][0]);
  int i0 = i > 0 ? i - 1 : 0, i3 = i + 2 < NTS ? i + 2 : NTS - 1;
  float v[4];
  for (int c = 1; c < 4; c++) v[c] = crm(TS[i0][c], TS[i][c], TS[i + 1][c], TS[i3][c], t);
  float a = p[0] > 0 ? v[1] : v[2], w = v[3], n = 2.15f;
  float ux = fabsf(p[0]) / a, uz = fabsf(p[2]) / w;
  float px = powf(ux, n), pz = powf(uz, n), r = powf(px + pz + 1e-12f, 1.f / n);
  float gx = powf(r, 1 - n) * powf(ux + 1e-9f, n - 1) / a, gz = powf(r, 1 - n) * powf(uz + 1e-9f, n - 1) / w;
  float d = (r - 1.f) / fmaxf(sqrtf(gx * gx + gz * gz), 1e-6f);
  return fmaxf(d, fmaxf(TS[0][0] - s, s - TS[NTS - 1][0]));
}

static float eval(const float *q, const float *p) {
  int t = (int)q[0];
  const float *P = q + 5;
  if (t == 3) return torso(p);
  if (t == 0) {  // elipsoide: c(3) R^T(9) r(3)
    float d[3] = {p[0] - P[0], p[1] - P[1], p[2] - P[2]}, l[3];
    for (int i = 0; i < 3; i++) l[i] = P[3 + 3 * i] * d[0] + P[4 + 3 * i] * d[1] + P[5 + 3 * i] * d[2];
    const float *r = P + 12;
    float k0 = sqrtf((l[0] / r[0]) * (l[0] / r[0]) + (l[1] / r[1]) * (l[1] / r[1]) + (l[2] / r[2]) * (l[2] / r[2]));
    float k1 = sqrtf((l[0] / (r[0] * r[0])) * (l[0] / (r[0] * r[0])) + (l[1] / (r[1] * r[1])) * (l[1] / (r[1] * r[1])) +
                     (l[2] / (r[2] * r[2])) * (l[2] / (r[2] * r[2])));
    if (k1 < 1e-9f) return -fminf(r[0], fminf(r[1], r[2]));
    return k0 * (k0 - 1.f) / k1;
  }
  if (t == 1) {  // cápsula: a b r
    float pa[3] = {p[0] - P[0], p[1] - P[1], p[2] - P[2]}, ba[3] = {P[3] - P[0], P[4] - P[1], P[5] - P[2]};
    float h = dot3(pa, ba) / dot3(ba, ba); h = fminf(1.f, fmaxf(0.f, h));
    float x = pa[0] - ba[0] * h, y = pa[1] - ba[1] * h, z = pa[2] - ba[2] * h;
    return sqrtf(x * x + y * y + z * z) - P[6];
  }
  // cono redondeado: a b ra rb
  float ba[3] = {P[3] - P[0], P[4] - P[1], P[5] - P[2]}, pa[3] = {p[0] - P[0], p[1] - P[1], p[2] - P[2]};
  float r1 = P[6], r2 = P[7];
  float l2 = dot3(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.f / l2;
  float y = dot3(pa, ba), z = y - l2;
  float w[3] = {pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y};
  float x2 = dot3(w, w), y2 = y * y * l2, z2 = z * z * l2;
  float k = (rr > 0 ? 1.f : -1.f) * rr * rr * x2;
  if ((z > 0 ? 1.f : -1.f) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - r2;
  if ((y > 0 ? 1.f : -1.f) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - r1;
  return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - r1;
}

int main(int argc, char **argv) {
  if (argc < 11) { fprintf(stderr, "uso\n"); return 1; }
  FILE *f = fopen(argv[1], "rb"); int n; if (fread(&n, 4, 1, f) != 1) return 1;
  Prim *pr = malloc(sizeof(Prim) * n); if (fread(pr, sizeof(Prim), n, f) != (size_t)n) return 1; fclose(f);
  float x0 = atof(argv[2]), y0 = atof(argv[3]), z0 = atof(argv[4]), h = atof(argv[5]);
  int nx = atoi(argv[6]), ny = atoi(argv[7]), nz = atoi(argv[8]);
  float *out = malloc(sizeof(float) * (size_t)nx * ny * nz); uint16_t *lab = malloc(2 * (size_t)nx * ny * nz);
  const float BIG = 8.f, KJ[5] = {0, 2.2f, 2.2f, 2.6f, 2.6f};
  for (int i = 0; i < nx; i++) {
    float p[3]; p[0] = x0 + i * h;
    for (int j = 0; j < ny; j++) {
      p[1] = y0 + j * h;
      for (int k = 0; k < nz; k++) {
        p[2] = z0 + k * h;
        float dg[5] = {BIG, BIG, BIG, BIG, BIG}, best = BIG; int has[5] = {0}, bl = 0xffff;
        for (int q = 0; q < n; q++) {
          const float *v = pr[q].v, *lo = v + 23, *hi = v + 26;
          if (p[0] < lo[0] || p[0] > hi[0] || p[1] < lo[1] || p[1] > hi[1] || p[2] < lo[2] || p[2] > hi[2]) continue;
          float d = eval(v, p); int g = (int)v[1];
          if (d < best) { best = d; bl = q; }
          dg[g] = has[g] ? smin(dg[g], d, v[2]) : d; has[g] = 1;
        }
        float D = dg[0];
        for (int g = 1; g < 5; g++) if (has[g]) D = fminf(D, has[0] ? smin(dg[0], dg[g], KJ[g]) : dg[g]);
        size_t id = ((size_t)i * ny + j) * nz + k; out[id] = D - .3f; lab[id] = (uint16_t)bl;  // leve inflado: pliegues más suaves
      }
    }
  }
  f = fopen(argv[9], "wb"); fwrite(out, sizeof(float), (size_t)nx * ny * nz, f); fclose(f);
  f = fopen(argv[10], "wb"); fwrite(lab, 2, (size_t)nx * ny * nz, f); fclose(f);
  return 0;
}
