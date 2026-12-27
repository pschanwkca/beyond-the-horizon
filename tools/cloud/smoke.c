// Four billows of smoke, each lit from six sides: what a game needs to light a flat picture of smoke from anywhere.
// gcc -O3 -march=native -ffast-math -fopenmp smoke.c -o smoke -lm; ./smoke out.raw   (4 pictures of 512 x 512 x 7 bytes: right left top bottom front back alpha)
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned u32; typedef float f;
static inline u32 H(int x, int y, int z, int s){ u32 h = (u32)x * 374761393u + (u32)y * 668265263u + (u32)z * 2246822519u + (u32)s * 3266489917u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 15; h *= 2654435761u; return h ^ (h >> 14); }
static inline f R(int x, int y, int z, int s){ return (H(x, y, z, s) & 0xffffff) / 16777216.f; }
static f vn(f x, f y, f z, int s){ f a = floorf(x), b = floorf(y), c = floorf(z); int i = (int)a, j = (int)b, k = (int)c; x -= a; y -= b; z -= c; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
#define L(t, p, q) ((p) + (t) * ((q) - (p)))
  return L(z, L(y, L(x, R(i, j, k, s), R(i + 1, j, k, s)), L(x, R(i, j + 1, k, s), R(i + 1, j + 1, k, s))), L(y, L(x, R(i, j, k + 1, s), R(i + 1, j, k + 1, s)), L(x, R(i, j + 1, k + 1, s), R(i + 1, j + 1, k + 1, s)))); }
static f wo(f x, f y, f z, int s){ int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); f m = 9; for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++){ f dx = i + a + R(i + a, j + b, k + c, s) - x, dy = j + b + R(i + a, j + b, k + c, s + 1) - y, dz = k + c + R(i + a, j + b, k + c, s + 2) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - fminf(1, sqrtf(m)); }
static inline f sm(f a, f b, f x){ x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
int main(int c, char **v){ enum { N = 224, M = 512 }; size_t n3 = (size_t)N * N * N; f *D = malloc(n3 * 4), *T[6]; for (int i = 0; i < 6; i++) T[i] = malloc(n3 * 4); unsigned char *O = malloc((size_t)4 * M * M * 7); f sg = 13.f / N * 2;
#define AT(i, j, k) (((size_t)(k) * N + (j)) * N + (i))
  for (int q = 0; q < 4; q++){ int s = 100 + q * 50;
#pragma omp parallel for schedule(dynamic, 4)
    for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++){ f x = (i + .5f) / N * 2 - 1, y = (j + .5f) / N * 2 - 1, z = (k + .5f) / N * 2 - 1, r = sqrtf(x * x + y * y * 1.12f + z * z); if (r > 1){ D[AT(i, j, k)] = 0; continue; }
      f wx = (vn(x * 2.2f + 5, y * 2.2f, z * 2.2f, s) - .5f) * .5f, wy = (vn(x * 2.2f, y * 2.2f + 9, z * 2.2f, s + 3) - .5f) * .5f; f X = x + wx, Y = y + wy, Z = z; f b = wo(X * 2.1f + q, Y * 2.1f, Z * 2.1f, s + 5) * .55f + wo(X * 4.7f, Y * 4.7f, Z * 4.7f, s + 11) * .27f + wo(X * 10.f, Y * 10.f, Z * 10.f, s + 17) * .13f + wo(X * 21.f, Y * 21.f, Z * 21.f, s + 23) * .07f; f e = b * 1.34f - r * 1.22f + .37f; D[AT(i, j, k)] = sm(.02f, .30f, e) * (.55f + .45f * sm(1, .2f, r)) * sm(.985f, .86f, r); }
    // light that has come through the smoke to each cell, from each side
#pragma omp parallel for
    for (int k = 0; k < N; k++) for (int j = 0; j < N; j++){ f a = 0, b = 0; for (int i = N - 1; i >= 0; i--){ T[0][AT(i, j, k)] = a; a += D[AT(i, j, k)] * sg; } for (int i = 0; i < N; i++){ T[1][AT(i, j, k)] = b; b += D[AT(i, j, k)] * sg; } }
#pragma omp parallel for
    for (int k = 0; k < N; k++) for (int i = 0; i < N; i++){ f a = 0, b = 0; for (int j = N - 1; j >= 0; j--){ T[2][AT(i, j, k)] = a; a += D[AT(i, j, k)] * sg; } for (int j = 0; j < N; j++){ T[3][AT(i, j, k)] = b; b += D[AT(i, j, k)] * sg; } }
#pragma omp parallel for
    for (int j = 0; j < N; j++) for (int i = 0; i < N; i++){ f a = 0, b = 0; for (int k = N - 1; k >= 0; k--){ T[4][AT(i, j, k)] = a; a += D[AT(i, j, k)] * sg; } for (int k = 0; k < N; k++){ T[5][AT(i, j, k)] = b; b += D[AT(i, j, k)] * sg; } }
#pragma omp parallel for
    for (int Yp = 0; Yp < M; Yp++) for (int Xp = 0; Xp < M; Xp++){ f fx = (Xp + .5f) / M * N - .5f, fy = (1 - (Yp + .5f) / M) * N - .5f; int i = (int)floorf(fx), j = (int)floorf(fy); fx -= i; fy -= j; if (i < 0) i = 0; if (j < 0) j = 0; if (i > N - 2) i = N - 2; if (j > N - 2) j = N - 2; f C[6] = { 0 }, t = 1, w = 0;
      for (int k = N - 1; k >= 0; k--){
#define BL(A) (((A)[AT(i, j, k)] * (1 - fx) + (A)[AT(i + 1, j, k)] * fx) * (1 - fy) + ((A)[AT(i, j + 1, k)] * (1 - fx) + (A)[AT(i + 1, j + 1, k)] * fx) * fy)
        f d = BL(D); if (d < .002f) continue; f a = 1 - expf(-d * sg * 1.5f), g = t * a; for (int m = 0; m < 6; m++){ f o = BL(T[m]); C[m] += g * (.62f * expf(-o * 1.0f) + .38f * expf(-o * .28f)); } w += g; t *= 1 - a; if (t < .004f) break; }
      unsigned char *o = O + (((size_t)q * M + Yp) * M + Xp) * 7; for (int m = 0; m < 6; m++) o[m] = (unsigned char)(255 * sqrtf(fminf(1, w > 1e-4f ? C[m] / w : 0)) + .5f); o[6] = (unsigned char)(255 * fminf(1, 1 - t) + .5f); } }
  FILE *F = fopen(v[1], "wb"); fwrite(O, 1, (size_t)4 * M * M * 7, F); fclose(F); return 0; }
