// Tiling 3D noise for the clouds: billows (Perlin folded into Worley) at 128 cubed, wisps at 64 cubed. gcc -O3 -march=native -ffast-math -fopenmp noise3.c -o noise3 -lm; ./noise3 base.raw detail.raw
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
typedef unsigned u32; typedef float f;
static inline u32 H(int x, int y, int z, int s){ u32 h = (u32)x * 374761393u + (u32)y * 668265263u + (u32)z * 2246822519u + (u32)s * 3266489917u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 15; h *= 2654435761u; return h ^ (h >> 14); }
static inline f R(int x, int y, int z, int s){ return (H(x, y, z, s) & 0xffffff) / 16777216.f; }
static inline int md(int a, int n){ a %= n; return a < 0 ? a + n : a; }
static f worley(f x, f y, f z, int n, int s){ x *= n; y *= n; z *= n; int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++){ int I = md(i + a, n), J = md(j + b, n), K = md(k + c, n); f dx = i + a + R(I, J, K, s) - x, dy = j + b + R(I, J, K, s + 1) - y, dz = k + c + R(I, J, K, s + 2) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } m = sqrtf(m); return m > 1 ? 0 : 1 - m; }
static inline f gr(int x, int y, int z, int n, int s, f a, f b, f c){ u32 h = H(md(x, n), md(y, n), md(z, n), s) % 12; f u = h < 8 ? a : b, v = h < 4 ? b : (h == 8 || h == 10) ? a : c; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
static f perlin(f x, f y, f z, int n, int s){ x *= n; y *= n; z *= n; int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f a = x - i, b = y - j, c = z - k, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10);
#define G(p, q, r) gr(i + p, j + q, k + r, n, s, a - p, b - q, c - r)
#define L(t, p, q) ((p) + (t) * ((q) - (p)))
  return L(w, L(v, L(u, G(0,0,0), G(1,0,0)), L(u, G(0,1,0), G(1,1,0))), L(v, L(u, G(0,0,1), G(1,0,1)), L(u, G(0,1,1), G(1,1,1)))); }
static f rm(f v, f a, f b, f c, f d){ return c + (v - a) / (b - a) * (d - c); }
static void out(const char *fn, f *v, int N){ size_t n = (size_t)N * N * N; f lo = 1e9, hi = -1e9; for (size_t i = 0; i < n; i++){ if (v[i] < lo) lo = v[i]; if (v[i] > hi) hi = v[i]; } unsigned char *o = malloc(n); for (size_t i = 0; i < n; i++) o[i] = (unsigned char)(255 * (v[i] - lo) / (hi - lo) + .5f); FILE *F = fopen(fn, "wb"); fwrite(o, 1, n, F); fclose(F); printf("%s %f %f\n", fn, lo, hi); }
int main(int c, char **a){ int N = 128; f *v = malloc(sizeof(f) * N * N * N);
#pragma omp parallel for
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++){ f x = (i + .5f) / N, y = (j + .5f) / N, z = (k + .5f) / N, p = 0, am = 1, nn = 0; int fr = 4; for (int o = 0; o < 5; o++){ p += am * perlin(x, y, z, fr, 11 + o * 7); nn += am; am *= .55f; fr *= 2; } p = .5f + .75f * p / nn; f w1 = worley(x, y, z, 4, 101) * .625f + worley(x, y, z, 8, 111) * .25f + worley(x, y, z, 16, 121) * .125f, w2 = worley(x, y, z, 8, 131) * .625f + worley(x, y, z, 16, 141) * .25f + worley(x, y, z, 32, 151) * .125f; f pw = rm(p, 0, 1, w1, 1); v[(k * N + j) * N + i] = rm(pw, -(1 - w2) * .55f, 1, 0, 1); }
  out(a[1], v, N); N = 64;
#pragma omp parallel for
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++){ f x = (i + .5f) / N, y = (j + .5f) / N, z = (k + .5f) / N; v[(k * N + j) * N + i] = worley(x, y, z, 5, 201) * .55f + worley(x, y, z, 10, 211) * .30f + worley(x, y, z, 20, 221) * .15f; }
  out(a[2], v, N); return 0; }
