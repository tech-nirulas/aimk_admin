import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import getDecryptedToken from "@/helpers/decryptToken.helper";
import { API_BASE_URL } from "@/utils/constants";

export interface ZoneOutlet {
  id: string;
  name: string;
  code: string;
}

export interface ZoneDetails {
  name: string;
  outletId: string;
  priority: number;
  pincodes: string[];
}

export interface DeliveryZone extends ZoneDetails {
  id: string;
  isActive: boolean;
  outlet: ZoneOutlet & { isActive: boolean };
}

export const deliveryZoneApiService = createApi({
  reducerPath: "deliveryZoneApiService",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: async (headers) => {
      const token = await getDecryptedToken();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["DeliveryZones"],
  endpoints: (builder) => ({
    getDeliveryZones: builder.query<{ data: { zones: DeliveryZone[]; outlets: ZoneOutlet[]; published: boolean } }, void>({
      query: () => "delivery-zone",
      providesTags: ["DeliveryZones"],
    }),
    createDeliveryZone: builder.mutation<unknown, ZoneDetails>({
      query: (body) => ({ url: "delivery-zone", method: "POST", body }),
      invalidatesTags: ["DeliveryZones"],
    }),
    updateDeliveryZone: builder.mutation<unknown, { id: string; changes: Partial<ZoneDetails> & { isActive?: true } }>({
      query: ({ id, changes }) => ({ url: `delivery-zone/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: ["DeliveryZones"],
    }),
    deactivateDeliveryZone: builder.mutation<unknown, string>({
      query: (id) => ({ url: `delivery-zone/${id}`, method: "DELETE" }),
      invalidatesTags: ["DeliveryZones"],
    }),
    publishDeliveryZones: builder.mutation<unknown, void>({
      query: () => ({ url: "delivery-zone/publish", method: "POST" }),
      invalidatesTags: ["DeliveryZones"],
    }),
  }),
});

export const {
  useGetDeliveryZonesQuery,
  useCreateDeliveryZoneMutation,
  useUpdateDeliveryZoneMutation,
  useDeactivateDeliveryZoneMutation,
  usePublishDeliveryZonesMutation,
} = deliveryZoneApiService;
