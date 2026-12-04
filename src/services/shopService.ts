import type { ShopPrices } from './shopPricing';
import { apiClient } from './apiClient';
import type { PrintShop } from './orderService';

type GcashQr = { gcash_qr_url: string | null };
export type ShopSettingsValues = {
 name: string;
 gcash_number: string;
 location: string | null;
 description: string | null;
 latitude: number | null;
 longitude: number | null;
 availability_override: boolean;
 opens_at: string;
 closes_at: string;
};
type MyShop = { pricing_matrix?: unknown } & GcashQr & Partial<ShopSettingsValues> & {
 id: string;
 name: string;
 status: string;
 verification_status: string;
 verification_rejection_reason?: string | null;
 availability_override?: boolean;
 opens_at?: string;
 closes_at?: string;
 timezone?: string;
 is_open?: boolean;
 shop_photo_url?: string | null;
};
let pendingShop: Promise<MyShop> | null = null;
const SHOP_LIST_TTL_MS = 30_000;
let pendingShops: Promise<PrintShop[]> | null = null;
let cachedShops: { shops: PrintShop[]; expiresAt: number } | null = null;

export const shopService = {
 invalidateShops(): void {
 cachedShops = null;
 pendingShops = null;
 },

 getShops(): Promise<PrintShop[]> {
 if (cachedShops && Date.now() < cachedShops.expiresAt) {
 return Promise.resolve(cachedShops.shops);
 }
 if (!pendingShops) {
 const request = apiClient<PrintShop[]>('/shops', { cache: 'no-store' }).then(shops => {
   if (pendingShops === request) cachedShops = { shops, expiresAt: Date.now() + SHOP_LIST_TTL_MS };
   return shops;
 }).finally(() => { if (pendingShops === request) pendingShops = null; });
 pendingShops = request;
 }
 return pendingShops;
 },

 getMyShop(): Promise<MyShop> {
 // Share concurrent layout/dashboard requests, without caching private data.
 if (!pendingShop) {
 pendingShop = apiClient<MyShop>('/shops/me', { cache: 'no-store' }).finally(() => { pendingShop = null; });
 }
 return pendingShop;
 },

 updateSettings(values: Partial<ShopSettingsValues> & { pricing?: ShopPrices }): Promise<ShopSettingsValues & { status: string; pricing_matrix?: unknown }> {
 return apiClient('/shops/me', { method: 'PATCH', body: JSON.stringify(values) });
 },

 uploadShopPhoto(file: File): Promise<{ shop_photo_url: string | null }> {
 const formData = new FormData();
 formData.append('photo', file);
 return apiClient('/shops/me/photo', { method: 'POST', body: formData });
 },

 async verifyPermit(file: File): Promise<unknown> {
 const formData = new FormData();
 formData.append('permit', file);

 return apiClient<unknown>('/shops/verify', {
 method: 'POST',
 body: formData,
 });
 },

 async getGcashQr(): Promise<GcashQr> {
 const { gcash_qr_url } = await this.getMyShop();
 return { gcash_qr_url };
 },

 async uploadGcashQr(file: File): Promise<GcashQr> {
 const formData = new FormData();
 formData.append('qrCode', file);

 return apiClient<GcashQr>('/shops/gcash-qr', {
 method: 'POST',
 body: formData,
 });
 },

 async removeGcashQr(): Promise<GcashQr> {
 return apiClient<GcashQr>('/shops/gcash-qr', { method: 'DELETE' });
 }
};
