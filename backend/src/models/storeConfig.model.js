import mongoose from 'mongoose';

const storeConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    shippingZones: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    paymentGateways: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    deliveryMethods: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    checkoutConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    storefrontCms: { type: mongoose.Schema.Types.Mixed, default: undefined },
    siteThemeConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    adminThemeConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    invoiceConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    generalSettings: { type: mongoose.Schema.Types.Mixed, default: undefined },
    orderStatuses: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    warehouses: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    rmaRequests: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    fraudAlerts: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    flashSales: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    automationRules: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    auditLogs: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    omnichannelConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    fraudConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    rmaConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    abandonedCartConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    upsellConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    staffAssignmentConfig: { type: mongoose.Schema.Types.Mixed, default: undefined },
    cmsGlobalKit: { type: mongoose.Schema.Types.Mixed, default: undefined },
    themePortalUrl: { type: String, default: undefined },
    hubLicense: { type: mongoose.Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true, minimize: false }
);

export const StoreConfig = mongoose.model('StoreConfig', storeConfigSchema);
