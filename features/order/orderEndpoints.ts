import { EndpointBuilder } from "@reduxjs/toolkit/query";

type EndpointDefinitions = EndpointBuilder<any, any, any>;

export type ScheduledView = "scheduled" | "handoff" | "informed" | "exceptions";

export type CheckoutPaymentMode = "BOTH" | "ONLINE_ONLY" | "COD_ONLY";

export interface CheckoutPaymentSettings {
  mode: CheckoutPaymentMode;
}

export interface SchedulingSettings {
  dailyCap: number;
  blockedDates: string[];
}

export const orderEndpoints = (builder: EndpointDefinitions) => ({
  getCheckoutPaymentSettings: builder.query<{ data: CheckoutPaymentSettings }, void>({
    query: () => ({ url: "order/admin/payment-settings" }),
    providesTags: ["CheckoutPaymentSettings"],
  }),
  saveCheckoutPaymentSettings: builder.mutation<{ data: CheckoutPaymentSettings }, CheckoutPaymentSettings>({
    query: (body) => ({ url: "order/admin/payment-settings", method: "PATCH", body }),
    invalidatesTags: (_result, error) => error ? [] : ["CheckoutPaymentSettings"],
  }),
  getSchedulingSettings: builder.query<{ data: SchedulingSettings }, void>({
    query: () => ({ url: "order/admin/scheduling-settings" }),
    providesTags: ["Order"],
  }),
  saveSchedulingSettings: builder.mutation<unknown, SchedulingSettings>({
    query: (body) => ({ url: "order/admin/scheduling-settings", method: "PATCH", body }),
    invalidatesTags: ["Order"],
  }),
  changeScheduledOrder: builder.mutation<unknown, {
    id: string;
    action: "scheduled-date" | "outlet-informed" | "cancel-scheduled";
    scheduledDeliveryDate?: string;
    outletId?: string;
  }>({
    query: ({ id, action, ...body }) => ({
      url: `order/admin/${id}/${action}`,
      method: action === "scheduled-date" ? "PATCH" : "POST",
      body,
    }),
    invalidatesTags: ["Order"],
  }),
  createOrder: builder.mutation<
    any,
    {
      orderType: string;
      deliveryAddressId: string;
      promoCode?: string;
    }
  >({
    query: (body) => ({
      url: "order",
      method: "POST",
      body,
    }),
  }),

  verifyPayment: builder.mutation<
    any,
    {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }
  >({
    query: (body) => ({
      url: "order/verify-payment",
      method: "POST",
      body,
    }),
  }),

  getOrders: builder.query<any, void>({
    query: () => ({
      url: "order",
      method: "GET",
    }),
    providesTags: ["Order"],
  }),

  getOrdersPaginated: builder.query<
    any,
    {
      page: number;
      limit: number;
      search?: string;
      isActive?: boolean;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    }
  >({
    query: (params) => ({
      url: "order/paginated",
      method: "GET",
      params: {
        page: params.page,
        limit: params.limit,
        ...(params.sortBy && { sortBy: params.sortBy }),
        ...(params.sortOrder && { sortOrder: params.sortOrder }),
      },
    }),
    providesTags: ["Order"],
  }),

  getOrder: builder.query<any, { id: string }>({
    query: ({ id }) => ({
      url: `order/${id}`,
      method: "GET",
    }),
    providesTags: ["Order"],
  }),

  getAllAdminOrders: builder.query<
    any,
    {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
      timeRange?: string;
      scheduledView?: ScheduledView;
      startDate?: string;
      endDate?: string;
    }
  >({
    query: (params) => ({
      url: "order/admin/all",
      method: "GET",
      params: {
        page: params.page,
        limit: params.limit,
        ...(params.search && { search: params.search }),
        ...(params.status && { status: params.status }),
        ...(params.sortBy && { sortBy: params.sortBy }),
        ...(params.sortOrder && { sortOrder: params.sortOrder }),
        ...(params.scheduledView && { scheduledView: params.scheduledView }),
        ...(params.timeRange && { timeRange: params.timeRange }),
        ...(params.startDate && { startDate: params.startDate }),
        ...(params.endDate && { endDate: params.endDate }),
      },
    }),
    providesTags: ["Order"],
  }),

  getAdminOrder: builder.query<any, { id: string }>({
    query: ({ id }) => ({
      url: `order/admin/${id}`,
      method: "GET",
    }),
    providesTags: ["Order"],
  }),

  updateOrderStatus: builder.mutation<any, { id: string; status: string }>({
    query: ({ id, status }) => ({
      url: `order/admin/${id}/status`,
      method: "PATCH",
      body: { status },
    }),
    invalidatesTags: ["Order"],
  }),

  assignOrderOutlet: builder.mutation<any, { id: string; outletId: string }>({
    query: ({ id, outletId }) => ({
      url: `order/admin/${id}/assign-outlet`,
      method: "PATCH",
      body: { outletId },
    }),
    invalidatesTags: ["Order"],
  }),
});
