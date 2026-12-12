// created by Lakshit Desai
// Request paths from the supplied Postman collection; no credentials or example bodies.
export const xtensoftEndpoints = {
  '01_authentication.login': {
    method: 'post',
    path: '/auth/login',
    public: true,
  },
  '01_authentication.refresh_token': {
    method: 'post',
    path: '/auth/refresh',
    public: true,
  },
  '01_authentication.get_current_user_me': {
    method: 'get',
    path: '/auth/me',
    public: false,
  },
  '01_authentication.update_profile': {
    method: 'patch',
    path: '/auth/profile',
    public: false,
  },
  '01_authentication.get_active_sessions': {
    method: 'get',
    path: '/auth/sessions',
    public: false,
  },
  '01_authentication.revoke_session': {
    method: 'delete',
    path: '/auth/sessions/{session_id}',
    public: false,
  },
  '01_authentication.change_password': {
    method: 'post',
    path: '/auth/change-password',
    public: false,
  },
  '01_authentication.logout': {
    method: 'post',
    path: '/auth/logout',
    public: false,
  },
  '01_authentication.register_new_account': {
    method: 'post',
    path: '/auth/register',
    public: true,
  },
  '01_authentication.verify_email': {
    method: 'post',
    path: '/auth/verify-email',
    public: true,
  },
  '01_authentication.resend_verification_email': {
    method: 'post',
    path: '/auth/resend-verification',
    public: true,
  },
  '01_authentication.forgot_password': {
    method: 'post',
    path: '/auth/forgot-password',
    public: true,
  },
  '01_authentication.reset_password': {
    method: 'post',
    path: '/auth/reset-password',
    public: true,
  },
  '02_dashboard.dashboard_overview': {
    method: 'get',
    path: '/dashboard/overview',
    public: false,
  },
  '02_dashboard.dashboard_credit_usage': {
    method: 'get',
    path: '/dashboard/credit-usage',
    public: false,
  },
  '02_dashboard.content_library_dashboard': {
    method: 'get',
    path: '/dashboard/content',
    public: false,
  },
  '02_dashboard.queue_summary': {
    method: 'get',
    path: '/dashboard/queue-summary',
    public: false,
  },
  '02_dashboard.list_runs_paginated': {
    method: 'get',
    path: '/runs',
    public: false,
  },
  '03_product_studio.get_all_studio_options_new_single_call': {
    method: 'get',
    path: '/studio/options',
    public: false,
  },
  '03_product_studio.taxonomy_summary_all_fields': {
    method: 'get',
    path: '/taxonomy',
    public: false,
  },
  '03_product_studio.taxonomy_segments': {
    method: 'get',
    path: '/taxonomy/segment',
    public: false,
  },
  '03_product_studio.taxonomy_garment_types_by_primary': {
    method: 'get',
    path: '/taxonomy/garment_type',
    public: false,
  },
  '03_product_studio.taxonomy_garment_subtypes_by_category': {
    method: 'get',
    path: '/taxonomy/garment_type',
    public: false,
  },
  '03_product_studio.taxonomy_ethnicity': {
    method: 'get',
    path: '/taxonomy/ethnicity',
    public: false,
  },
  '03_product_studio.taxonomy_hair': {
    method: 'get',
    path: '/taxonomy/hair',
    public: false,
  },
  '03_product_studio.taxonomy_poses': {
    method: 'get',
    path: '/taxonomy/poses',
    public: false,
  },
  '03_product_studio.taxonomy_backgrounds': {
    method: 'get',
    path: '/taxonomy/backgrounds',
    public: false,
  },
  '03_product_studio.taxonomy_fittings': {
    method: 'get',
    path: '/taxonomy/fittings',
    public: false,
  },
  '03_product_studio.taxonomy_shoes': {
    method: 'get',
    path: '/taxonomy/shoes',
    public: false,
  },
  '03_product_studio.taxonomy_accessories': {
    method: 'get',
    path: '/taxonomy/accessories',
    public: false,
  },
  '03_product_studio.taxonomy_sleeve_lengths': {
    method: 'get',
    path: '/taxonomy/sleeve_lengths',
    public: false,
  },
  '03_product_studio.taxonomy_bottom_lengths': {
    method: 'get',
    path: '/taxonomy/bottom_lengths',
    public: false,
  },
  '03_product_studio.logo_outro_animations': {
    method: 'get',
    path: '/studio/logo-outro-animations',
    public: false,
  },
  '03_product_studio.relations_for_relation_group_shots': {
    method: 'get',
    path: '/relations',
    public: false,
  },
  '03_product_studio.themes_for_creative_themes': {
    method: 'get',
    path: '/themes',
    public: false,
  },
  '03_product_studio.generate_product_image': {
    method: 'post',
    path: '/studio/generate',
    public: false,
  },
  '03_product_studio.generate_product_image_async_job_queue': {
    method: 'post',
    path: '/product-studio/jobs',
    public: false,
  },
  '03_product_studio.plan_video_shot_plan_preview': {
    method: 'post',
    path: '/studio/plan-video',
    public: false,
  },
  '03_product_studio.upscale_image': {
    method: 'post',
    path: '/studio/runs/{run_id}/upscale',
    public: false,
  },
  '03_product_studio.upscale_video': {
    method: 'post',
    path: '/studio/runs/{run_id}/upscale-video',
    public: false,
  },
  '04_marketing_post.list_photoshoot_runs_for_marketing_source': {
    method: 'get',
    path: '/marketing/photoshoot-runs',
    public: false,
  },
  '04_marketing_post.plan_marketing_video_shot_plan': {
    method: 'post',
    path: '/marketing/plan-video',
    public: false,
  },
  '04_marketing_post.generate_marketing_post': {
    method: 'post',
    path: '/marketing/generate',
    public: false,
  },
  '05_content_runs_review_screen.get_run_detail': {
    method: 'get',
    path: '/runs/{run_id}',
    public: false,
  },
  '05_content_runs_review_screen.update_post_copy_caption_hashtags_cta': {
    method: 'patch',
    path: '/runs/{run_id}/post-data',
    public: false,
  },
  '05_content_runs_review_screen.request_regeneration_approval_changes': {
    method: 'post',
    path: '/runs/{run_id}/approval',
    public: false,
  },
  '05_content_runs_review_screen.download_artifact_image_video': {
    method: 'get',
    path: '/runs/{run_id}/artifacts/image.jpg',
    public: false,
  },
  '05_content_runs_review_screen.delete_run': {
    method: 'delete',
    path: '/runs/{run_id}',
    public: false,
  },
  '06_jobs_async_queue.list_jobs': {
    method: 'get',
    path: '/jobs',
    public: false,
  },
  '06_jobs_async_queue.get_job_status': {
    method: 'get',
    path: '/jobs/{job_id}',
    public: false,
  },
  '06_jobs_async_queue.get_job_timeline': {
    method: 'get',
    path: '/jobs/{job_id}/timeline',
    public: false,
  },
  '06_jobs_async_queue.retry_failed_job': {
    method: 'post',
    path: '/jobs/{job_id}/retry',
    public: false,
  },
  '07_calendar.list_slots': {
    method: 'get',
    path: '/calendar/slots',
    public: false,
  },
  '07_calendar.cost_preview': {
    method: 'get',
    path: '/calendar/cost-preview',
    public: false,
  },
  '07_calendar.get_slot_detail': {
    method: 'get',
    path: '/calendar/slots/{slot_id}',
    public: false,
  },
  '07_calendar.create_slot': {
    method: 'post',
    path: '/calendar/slots',
    public: false,
  },
  '07_calendar.update_slot': {
    method: 'patch',
    path: '/calendar/slots/{slot_id}',
    public: false,
  },
  '07_calendar.cancel_slot': {
    method: 'post',
    path: '/calendar/slots/{slot_id}/cancel',
    public: false,
  },
  '07_calendar.duplicate_slot': {
    method: 'post',
    path: '/calendar/slots/{slot_id}/duplicate',
    public: false,
  },
  '07_calendar.upload_slot_photo': {
    method: 'post',
    path: '/calendar/slots/{slot_id}/photo',
    public: false,
  },
  '07_calendar.get_slot_photo': {
    method: 'get',
    path: '/calendar/slots/{slot_id}/photo',
    public: false,
  },
  '08_photo_pool.list_photo_pool': {
    method: 'get',
    path: '/photo-pool',
    public: false,
  },
  '08_photo_pool.upload_photos_batch': {
    method: 'post',
    path: '/photo-pool/batch',
    public: false,
  },
  '08_photo_pool.get_pool_photo': {
    method: 'get',
    path: '/photo-pool/{photo_id}/photo',
    public: false,
  },
  '08_photo_pool.delete_pool_photo': {
    method: 'delete',
    path: '/photo-pool/{photo_id}',
    public: false,
  },
  '09_plan_month_ai_calendar_planner.preview_plan_month': {
    method: 'post',
    path: '/calendar/plan-month/preview',
    public: false,
  },
  '09_plan_month_ai_calendar_planner.apply_plan_month': {
    method: 'post',
    path: '/calendar/plan-month',
    public: false,
  },
  '10_review_approval_calendar.review_queue': {
    method: 'get',
    path: '/review/queue',
    public: false,
  },
  '10_review_approval_calendar.pending_review_count': {
    method: 'get',
    path: '/review/pending-count',
    public: false,
  },
  '10_review_approval_calendar.get_slot_review_detail': {
    method: 'get',
    path: '/slots/{slot_id}/review',
    public: false,
  },
  '10_review_approval_calendar.approve_slot': {
    method: 'post',
    path: '/slots/{slot_id}/approve',
    public: false,
  },
  '10_review_approval_calendar.bulk_approve': {
    method: 'post',
    path: '/review/bulk-approve',
    public: false,
  },
  '10_review_approval_calendar.reject_slot': {
    method: 'post',
    path: '/slots/{slot_id}/reject',
    public: false,
  },
  '10_review_approval_calendar.update_slot_copy_manual': {
    method: 'post',
    path: '/slots/{slot_id}/copy/manual',
    public: false,
  },
  '10_review_approval_calendar.generate_slot_copy_ai': {
    method: 'post',
    path: '/slots/{slot_id}/copy/ai',
    public: false,
  },
  '10_review_approval_calendar.auto_approval_settings': {
    method: 'put',
    path: '/tenant/settings/auto-approval',
    public: false,
  },
  '11_generation_calendar_slot.get_slot_generation_status': {
    method: 'get',
    path: '/calendar/slots/{slot_id}/generation',
    public: false,
  },
  '11_generation_calendar_slot.retry_slot_generation': {
    method: 'post',
    path: '/calendar/slots/{slot_id}/generation/retry',
    public: false,
  },
  '12_publishing.retry_publishing': {
    method: 'post',
    path: '/calendar/slots/{slot_id}/publish/retry',
    public: false,
  },
  '12_publishing.get_publish_status': {
    method: 'get',
    path: '/calendar/slots/{slot_id}/publish-status',
    public: false,
  },
  '12_publishing.get_slot_analytics': {
    method: 'get',
    path: '/calendar/slots/{slot_id}/analytics',
    public: false,
  },
  '13_instagram_integration.get_instagram_status': {
    method: 'get',
    path: '/integrations/instagram',
    public: false,
  },
  '13_instagram_integration.start_oauth_connect': {
    method: 'post',
    path: '/integrations/instagram/connect/start',
    public: false,
  },
  '13_instagram_integration.list_pending_pages': {
    method: 'get',
    path: '/integrations/instagram/pages',
    public: false,
  },
  '13_instagram_integration.select_instagram_page': {
    method: 'post',
    path: '/integrations/instagram/select-page',
    public: false,
  },
  '13_instagram_integration.confirm_replace_account': {
    method: 'post',
    path: '/integrations/instagram/confirm-replace',
    public: false,
  },
  '13_instagram_integration.assisted_setup': {
    method: 'post',
    path: '/integrations/instagram/assisted-setup',
    public: false,
  },
  '13_instagram_integration.retry_failed_connection': {
    method: 'post',
    path: '/integrations/instagram/retry-failed',
    public: false,
  },
  '13_instagram_integration.disconnect_instagram': {
    method: 'delete',
    path: '/integrations/instagram',
    public: false,
  },
  '14_company_profile.get_company_profile': {
    method: 'get',
    path: '/settings/company-profile',
    public: false,
  },
  '14_company_profile.get_profile_status': {
    method: 'get',
    path: '/settings/company-profile/status',
    public: false,
  },
  '14_company_profile.update_company_profile': {
    method: 'put',
    path: '/settings/company-profile',
    public: false,
  },
  '14_company_profile.start_contact_verification': {
    method: 'post',
    path: '/settings/company-profile/contacts/whatsapp/verify/start',
    public: false,
  },
  '14_company_profile.confirm_contact_verification': {
    method: 'post',
    path: '/settings/company-profile/contacts/verify/confirm',
    public: false,
  },
  '14_company_profile.send_test_alert': {
    method: 'post',
    path: '/settings/company-profile/test-alert',
    public: false,
  },
  '15_brand_kit_settings.get_brand_kit': {
    method: 'get',
    path: '/settings/brand-kit',
    public: false,
  },
  '15_brand_kit_settings.get_brand_kit_logo_image': {
    method: 'get',
    path: '/settings/brand-kit/logo',
    public: false,
  },
  '15_brand_kit_settings.save_brand_kit_upload_logo_settings': {
    method: 'put',
    path: '/settings/brand-kit',
    public: false,
  },
  '15_brand_kit_settings.delete_brand_kit': {
    method: 'delete',
    path: '/settings/brand-kit',
    public: false,
  },
  '15_brand_kit_settings.get_preview_image': {
    method: 'get',
    path: '/settings/brand-kit/preview-image',
    public: false,
  },
  '15_brand_kit_settings.get_preview_image_meta': {
    method: 'get',
    path: '/settings/brand-kit/preview-image/meta',
    public: false,
  },
  '15_brand_kit_settings.save_preview_image': {
    method: 'put',
    path: '/settings/brand-kit/preview-image',
    public: false,
  },
  '15_brand_kit_settings.delete_preview_image': {
    method: 'delete',
    path: '/settings/brand-kit/preview-image',
    public: false,
  },
  '15_brand_kit_settings.render_brand_kit_preview_live_composite': {
    method: 'post',
    path: '/settings/brand-kit/preview',
    public: false,
  },
  '15_brand_kit_settings.get_watermark_settings': {
    method: 'get',
    path: '/settings/watermark',
    public: false,
  },
  '15_brand_kit_settings.get_watermark_image': {
    method: 'get',
    path: '/settings/watermark/image',
    public: false,
  },
  '15_brand_kit_settings.save_watermark_settings': {
    method: 'put',
    path: '/settings/watermark',
    public: false,
  },
  '15_brand_kit_settings.delete_watermark': {
    method: 'delete',
    path: '/settings/watermark',
    public: false,
  },
  '15_brand_kit_settings.get_design_number_settings': {
    method: 'get',
    path: '/settings/design-number',
    public: false,
  },
  '15_brand_kit_settings.save_design_number_settings': {
    method: 'put',
    path: '/settings/design-number',
    public: false,
  },
  '15_brand_kit_settings.delete_design_number_settings': {
    method: 'delete',
    path: '/settings/design-number',
    public: false,
  },
  '16_notifications.list_notifications': {
    method: 'get',
    path: '/notifications',
    public: false,
  },
  '16_notifications.unread_count': {
    method: 'get',
    path: '/notifications/unread-count',
    public: false,
  },
  '16_notifications.mark_notification_read': {
    method: 'post',
    path: '/notifications/{notification_id}/read',
    public: false,
  },
  '16_notifications.mark_all_read': {
    method: 'post',
    path: '/notifications/read-all',
    public: false,
  },
  '16_notifications.get_notification_preferences': {
    method: 'get',
    path: '/notifications/preferences',
    public: false,
  },
  '16_notifications.update_notification_preferences': {
    method: 'put',
    path: '/notifications/preferences',
    public: false,
  },
  '16_notifications.get_tenant_notification_settings': {
    method: 'get',
    path: '/notifications/tenant-settings',
    public: false,
  },
  '16_notifications.update_tenant_notification_settings': {
    method: 'put',
    path: '/notifications/tenant-settings',
    public: false,
  },
  '17_team_management.send_team_invite': {
    method: 'post',
    path: '/team/invites',
    public: false,
  },
  '17_team_management.list_pending_invites': {
    method: 'get',
    path: '/team/invites',
    public: false,
  },
  '17_team_management.resend_invite': {
    method: 'post',
    path: '/team/invites/{invite_id}/resend',
    public: false,
  },
  '17_team_management.cancel_invite': {
    method: 'delete',
    path: '/team/invites/{invite_id}',
    public: false,
  },
  '17_team_management.get_user_open_slots': {
    method: 'get',
    path: '/team/users/{user_id}/open-slots',
    public: false,
  },
  '17_team_management.deactivate_user': {
    method: 'post',
    path: '/team/users/{user_id}/deactivate',
    public: false,
  },
  '17_team_management.reactivate_user': {
    method: 'post',
    path: '/team/users/{user_id}/reactivate',
    public: false,
  },
  '17_team_management.get_invite_info_accept_flow': {
    method: 'get',
    path: '/auth/invite-info',
    public: true,
  },
  '17_team_management.accept_invite': {
    method: 'post',
    path: '/auth/accept-invite',
    public: true,
  },
  '18_billing_wallet.list_plans_user': {
    method: 'get',
    path: '/billing/plans',
    public: false,
  },
  '18_billing_wallet.get_credit_costs': {
    method: 'get',
    path: '/billing/credit-costs',
    public: false,
  },
  '18_billing_wallet.get_wallet': {
    method: 'get',
    path: '/billing/wallet',
    public: false,
  },
  '18_billing_wallet.wallet_transactions': {
    method: 'get',
    path: '/billing/wallet/transactions',
    public: false,
  },
  '18_billing_wallet.team_billing_summary': {
    method: 'get',
    path: '/team/billing',
    public: false,
  },
  '18_billing_wallet.create_payment_order_top_up': {
    method: 'post',
    path: '/billing/orders',
    public: false,
  },
  '18_billing_wallet.list_orders': {
    method: 'get',
    path: '/billing/orders',
    public: false,
  },
  '18_billing_wallet.verify_payment_after_razorpay': {
    method: 'post',
    path: '/billing/orders/{order_id}/verify',
    public: false,
  },
  '18_billing_wallet.subscription_checkout': {
    method: 'post',
    path: '/billing/subscription/checkout',
    public: false,
  },
  '18_billing_wallet.get_subscription': {
    method: 'get',
    path: '/billing/subscription',
    public: false,
  },
  '18_billing_wallet.cost_preview': {
    method: 'get',
    path: '/billing/cost-preview',
    public: false,
  },
  '18_billing_wallet.cost_estimate': {
    method: 'post',
    path: '/billing/cost-estimate',
    public: false,
  },
  '18_billing_wallet.notify_owner_insufficient_credits': {
    method: 'post',
    path: '/billing/notify-owner',
    public: false,
  },
  '18_billing_wallet.get_billing_profile': {
    method: 'get',
    path: '/billing/profile',
    public: false,
  },
  '18_billing_wallet.save_billing_profile': {
    method: 'put',
    path: '/billing/profile',
    public: false,
  },
  '18_billing_wallet.list_invoices': {
    method: 'get',
    path: '/billing/invoices',
    public: false,
  },
  '18_billing_wallet.get_invoice_detail': {
    method: 'get',
    path: '/billing/invoices/{invoice_id}',
    public: false,
  },
  '18_billing_wallet.download_invoice_pdf': {
    method: 'get',
    path: '/billing/invoices/{invoice_id}/pdf',
    public: false,
  },
  '18_billing_wallet.get_ledger': {
    method: 'get',
    path: '/billing/ledger',
    public: false,
  },
  '18_billing_wallet.tax_quote': {
    method: 'get',
    path: '/billing/tax-quote',
    public: false,
  },
  '18_billing_wallet.public_plans_no_auth': {
    method: 'get',
    path: '/public/plans',
    public: true,
  },
  '18_billing_wallet.public_subscription_plans_no_auth': {
    method: 'get',
    path: '/subscription-plans/public',
    public: true,
  },
  '19_admin_providers_users.list_providers': {
    method: 'get',
    path: '/admin/providers',
    public: false,
  },
  '19_admin_providers_users.create_provider': {
    method: 'post',
    path: '/admin/providers',
    public: false,
  },
  '19_admin_providers_users.get_provider_detail': {
    method: 'get',
    path: '/admin/providers/{provider_id}',
    public: false,
  },
  '19_admin_providers_users.update_provider': {
    method: 'patch',
    path: '/admin/providers/{provider_id}',
    public: false,
  },
  '19_admin_providers_users.list_all_users': {
    method: 'get',
    path: '/users',
    public: false,
  },
  '19_admin_providers_users.create_user': {
    method: 'post',
    path: '/users',
    public: false,
  },
  '19_admin_providers_users.get_user': {
    method: 'get',
    path: '/users/{user_id}',
    public: false,
  },
  '19_admin_providers_users.update_user': {
    method: 'patch',
    path: '/users/{user_id}',
    public: false,
  },
  '19_admin_providers_users.revoke_user_sessions': {
    method: 'post',
    path: '/users/{user_id}/revoke-sessions',
    public: false,
  },
  '19_admin_providers_users.admin_verify_user_email': {
    method: 'post',
    path: '/admin/users/{user_id}/verify-email',
    public: false,
  },
  '19_admin_providers_users.admin_resend_verification': {
    method: 'post',
    path: '/admin/users/{user_id}/resend-verification',
    public: false,
  },
  '19_admin_providers_users.unlock_user_account': {
    method: 'post',
    path: '/admin/users/{user_id}/unlock',
    public: false,
  },
  '20_admin_billing.list_all_plans_admin': {
    method: 'get',
    path: '/admin/billing/plans',
    public: false,
  },
  '20_admin_billing.create_plan': {
    method: 'post',
    path: '/admin/billing/plans',
    public: false,
  },
  '20_admin_billing.get_plan_admin': {
    method: 'get',
    path: '/admin/billing/plans/{plan_id}',
    public: false,
  },
  '20_admin_billing.update_plan': {
    method: 'patch',
    path: '/admin/billing/plans/{plan_id}',
    public: false,
  },
  '20_admin_billing.update_credit_cost': {
    method: 'patch',
    path: '/admin/billing/credit-costs/{key}',
    public: false,
  },
  '20_admin_billing.list_all_wallets_admin': {
    method: 'get',
    path: '/admin/billing/wallets',
    public: false,
  },
  '20_admin_billing.user_wallet_transactions_admin': {
    method: 'get',
    path: '/admin/billing/wallets/{user_id}/transactions',
    public: false,
  },
  '20_admin_billing.admin_adjust_wallet_user': {
    method: 'post',
    path: '/admin/billing/wallets/{user_id}/adjust',
    public: false,
  },
  '20_admin_billing.admin_adjust_wallet_tenant': {
    method: 'post',
    path: '/admin/billing/tenant-wallets/{tenant_id}/adjust',
    public: false,
  },
  '20_admin_billing.tenant_wallet_transactions_admin': {
    method: 'get',
    path: '/admin/billing/tenant-wallets/{tenant_id}/transactions',
    public: false,
  },
  '20_admin_billing.list_all_orders_admin': {
    method: 'get',
    path: '/admin/billing/orders',
    public: false,
  },
  '20_admin_billing.get_billing_settings_admin': {
    method: 'get',
    path: '/admin/billing/settings',
    public: false,
  },
  '20_admin_billing.update_billing_settings': {
    method: 'put',
    path: '/admin/billing/settings',
    public: false,
  },
  '20_admin_billing.list_all_payments_admin': {
    method: 'get',
    path: '/admin/payments',
    public: false,
  },
  '20_admin_billing.refund_payment_admin': {
    method: 'post',
    path: '/admin/payments/{order_id}/refund',
    public: false,
  },
  '20_admin_billing.list_subscription_plans_admin': {
    method: 'get',
    path: '/admin/subscription-plans',
    public: false,
  },
  '20_admin_billing.create_subscription_plan': {
    method: 'post',
    path: '/admin/subscription-plans',
    public: false,
  },
  '20_admin_billing.update_subscription_plan': {
    method: 'patch',
    path: '/admin/subscription-plans/{plan_id}',
    public: false,
  },
  '20_admin_billing.set_provider_subscription': {
    method: 'put',
    path: '/admin/providers/{provider_id}/subscription',
    public: false,
  },
  '20_admin_billing.suspend_provider': {
    method: 'post',
    path: '/admin/providers/{provider_id}/suspend',
    public: false,
  },
  '20_admin_billing.reactivate_provider': {
    method: 'post',
    path: '/admin/providers/{provider_id}/reactivate',
    public: false,
  },
  '20_admin_billing.provider_usage_admin': {
    method: 'get',
    path: '/admin/providers/{provider_id}/usage',
    public: false,
  },
  '21_admin_creative_settings.list_relations_admin': {
    method: 'get',
    path: '/admin/relations',
    public: false,
  },
  '21_admin_creative_settings.create_relation': {
    method: 'post',
    path: '/admin/relations',
    public: false,
  },
  '21_admin_creative_settings.update_relation': {
    method: 'patch',
    path: '/admin/relations/{relation_id}',
    public: false,
  },
  '21_admin_creative_settings.delete_relation': {
    method: 'delete',
    path: '/admin/relations/{relation_id}',
    public: false,
  },
  '21_admin_creative_settings.list_themes_admin': {
    method: 'get',
    path: '/admin/themes',
    public: false,
  },
  '21_admin_creative_settings.create_theme': {
    method: 'post',
    path: '/admin/themes',
    public: false,
  },
  '21_admin_creative_settings.update_theme': {
    method: 'patch',
    path: '/admin/themes/{theme_id}',
    public: false,
  },
  '21_admin_creative_settings.delete_theme': {
    method: 'delete',
    path: '/admin/themes/{theme_id}',
    public: false,
  },
  '21_admin_creative_settings.add_theme_scenario': {
    method: 'post',
    path: '/admin/themes/{theme_id}/scenarios',
    public: false,
  },
  '21_admin_creative_settings.update_theme_scenario': {
    method: 'patch',
    path: '/admin/themes/{theme_id}/scenarios/{scenario_id}',
    public: false,
  },
  '21_admin_creative_settings.delete_theme_scenario': {
    method: 'delete',
    path: '/admin/themes/{theme_id}/scenarios/{scenario_id}',
    public: false,
  },
  '22_admin_system_console.system_health_detailed': {
    method: 'get',
    path: '/health',
    public: false,
  },
  '22_admin_system_console.readiness_check': {
    method: 'get',
    path: '/health/ready',
    public: true,
  },
  '22_admin_system_console.get_rate_limits': {
    method: 'get',
    path: '/admin/rate-limits',
    public: false,
  },
  '22_admin_system_console.update_rate_limit': {
    method: 'patch',
    path: '/admin/rate-limits/{key}',
    public: false,
  },
  '22_admin_system_console.get_ai_thresholds': {
    method: 'get',
    path: '/admin/ai-thresholds',
    public: false,
  },
  '22_admin_system_console.update_ai_threshold': {
    method: 'patch',
    path: '/admin/ai-thresholds/{key}',
    public: false,
  },
  '22_admin_system_console.audit_logs': {
    method: 'get',
    path: '/admin/audit-logs',
    public: false,
  },
  '22_admin_system_console.admin_system_health': {
    method: 'get',
    path: '/admin/system/health',
    public: false,
  },
  '22_admin_system_console.refresh_system_health': {
    method: 'post',
    path: '/admin/system/health/refresh',
    public: false,
  },
  '22_admin_system_console.system_health_history': {
    method: 'get',
    path: '/admin/system/health/history',
    public: false,
  },
  '22_admin_system_console.provider_slots_trace_admin': {
    method: 'get',
    path: '/admin/providers/{provider_id}/slots',
    public: false,
  },
  '22_admin_system_console.slot_trace_detail_admin': {
    method: 'get',
    path: '/admin/providers/{provider_id}/slots/{slot_id}/trace',
    public: false,
  },
  '22_admin_system_console.slot_content_admin': {
    method: 'get',
    path: '/admin/providers/{provider_id}/slots/{slot_id}/content',
    public: false,
  },
  '22_admin_system_console.get_support_access': {
    method: 'get',
    path: '/support-access',
    public: false,
  },
  '22_admin_system_console.grant_support_access': {
    method: 'put',
    path: '/support-access',
    public: false,
  },
  '22_admin_system_console.revoke_support_access': {
    method: 'delete',
    path: '/support-access',
    public: false,
  },
  '22_admin_system_console.notification_health_admin': {
    method: 'get',
    path: '/admin/notifications/health',
    public: false,
  },
  '22_admin_system_console.notification_deliveries_admin': {
    method: 'get',
    path: '/admin/notifications/deliveries',
    public: false,
  },
  '22_admin_system_console.resend_notification_delivery': {
    method: 'post',
    path: '/admin/notifications/deliveries/{delivery_id}/resend',
    public: false,
  },
  '22_admin_system_console.support_tasks_admin': {
    method: 'get',
    path: '/admin/support-tasks',
    public: false,
  },
  '22_admin_system_console.update_support_task': {
    method: 'patch',
    path: '/admin/support-tasks/{task_id}',
    public: false,
  },
  '22_admin_system_console.generation_health_admin': {
    method: 'get',
    path: '/admin/generation/health',
    public: false,
  },
  '23_privacy.request_data_export': {
    method: 'post',
    path: '/privacy/export',
    public: false,
  },
  '23_privacy.get_export_status': {
    method: 'get',
    path: '/privacy/export/{export_id}',
    public: false,
  },
  '23_privacy.request_account_deletion': {
    method: 'post',
    path: '/privacy/delete',
    public: false,
  },
  '23_privacy.confirm_deletion': {
    method: 'post',
    path: '/privacy/delete/confirm/{token}',
    public: true,
  },
  '23_privacy.cancel_deletion': {
    method: 'post',
    path: '/privacy/delete/cancel',
    public: false,
  },
  '23_privacy.privacy_status': {
    method: 'get',
    path: '/privacy/status',
    public: false,
  },
};
