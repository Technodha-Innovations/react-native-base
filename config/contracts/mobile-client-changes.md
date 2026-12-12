# Mobile App Integration Changes

Mobile app must implement these changes to stay in sync.

---

# Part A — Company Profile & Jobs API Changes

## A1. Company Profile — New Field: `content_language`

A new required field `content_language` was added to the company profile.
It controls the voiceover language used in all Product Studio videos.

| Property | Value |
|----------|-------|
| Field name | `content_language` |
| Type | String (enum) |
| Allowed values | `"English"`, `"Hindi"`, `"Hinglish"`, `"Gujarati"` |
| Default | `"English"` |

**Where it shows:** Onboarding Step 1 — below the "City" field.
Label: **Content language** · Hint: "The language used for voiceover in product videos and marketing copy."

### GET Company Profile

```
GET /api/settings/company-profile
Authorization: Bearer <token>
```

Response now includes `content_language`:

```json
{
  "business_name": "Aarav Textiles",
  "seller_type": "wholesaler",
  "city": "Surat",
  "content_language": "English",
  "brand_tone": "professional",
  "target_audience": "Retailers",
  "default_cta": "Message us for the latest catalogue",
  "signature_hashtags": ["SuratFashion", "AaravTextiles"],
  "alert_email": "owner@example.com",
  "next_step": null,
  "complete": true
}
```

### PUT Company Profile — Onboarding Step 1

Send `content_language` along with other Step 1 fields.

```bash
curl -X PUT "https://your-domain.com/api/settings/company-profile" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "business_name": "Aarav Textiles",
    "seller_type": "wholesaler",
    "city": "Surat",
    "content_language": "Hindi"
  }'
```

**Success (200):**
```json
{
  "business_name": "Aarav Textiles",
  "seller_type": "wholesaler",
  "city": "Surat",
  "content_language": "Hindi",
  "next_step": 2,
  "complete": false
}
```

**Validation error (422) — invalid value:**
```json
{
  "detail": [
    {
      "loc": ["body", "content_language"],
      "msg": "value is not a valid enumeration member",
      "type": "type_error.enum"
    }
  ]
}
```

### Onboarding Step 1 — Full Field List

| Field | Type | Required |
|-------|------|----------|
| `business_name` | String, max 200 | Yes |
| `seller_type` | Enum: `manufacturer`, `wholesaler`, `retailer` | Yes |
| `city` | String, max 120 | Yes |
| `content_language` | Enum: `English`, `Hindi`, `Hinglish`, `Gujarati` | Yes |

**Mobile actions:**
- Onboarding Step 1 — add language picker after "City"
- Settings → Company Profile — add same picker so existing users can update it
- Pre-select the stored value when loading the form
- Send as `content_language` in the PUT body

---

## A2. Product Studio Video — `theme_custom` max length increased

| Field | Before | After |
|-------|--------|-------|
| `theme_custom` | max 200 chars | max **500 chars** |

**Mobile:** Update character counter / validation on the theme input from 200 → 500. No API call change needed.

---

## A3. Jobs API — New `credit_status` field

All 3 job endpoints now return `credit_status`.

```
GET /api/jobs
GET /api/jobs/{job_id}
GET /api/jobs/{job_id}/poll
```

| Value | Meaning |
|-------|---------|
| `pending` | Credits temporarily held (job is running) |
| `settled` | Credits charged (job completed) |
| `released` | Credits returned (job failed or cancelled) |
| `not_charged` | No credits were held |

```bash
curl -X GET "https://your-domain.com/api/jobs/abc-123" \
  -H "Authorization: Bearer <token>"
```

**Response:**
```json
{
  "job_id": "abc-123",
  "run_id": "run-xyz",
  "status": "failed",
  "post_type": "catalog_video_single_prompt",
  "attempt_count": 1,
  "max_attempts": 3,
  "credit_status": "released",
  "can_retry": true,
  "last_error": {
    "code": "content_policy_violation",
    "message": "Clip failed safety check"
  },
  "queued_at": "2026-11-25T10:00:00",
  "started_at": "2026-11-25T10:00:05",
  "finished_at": "2026-11-25T10:00:30"
}
```

**Mobile:** Show credit status on the job status screen:
- `pending` → "Credits held"
- `settled` → "Credits charged"
- `released` → "Credits returned"
- `not_charged` → hide

---

## A4. Failed Job — Error Detail Screen

When the user taps "View failure details" on a failed job, call the job API live to get structured error info.

```bash
curl -X GET "https://your-domain.com/api/jobs/{job_id}" \
  -H "Authorization: Bearer <token>"
```

| Label | Source field |
|-------|-------------|
| Reason | `last_error.code` |
| Attempt | `attempt_count` / `max_attempts` |
| Finished at | `finished_at` |
| Credits | `credit_status` → human-readable label |

**Example screen layout:**
```
Reason:    content_policy_violation
Attempt:   1 of 3
Finished:  25 Nov 2026, 10:00
Credits:   Released — no credits were charged

[Technical details]
{ "code": "content_policy_violation", "message": "..." }
```

---

## Part A — Summary

| Feature | Action |
|---------|--------|
| `content_language` on company profile | Add language picker to onboarding Step 1 + Settings profile screen |
| `theme_custom` max 500 chars | Update char limit on theme input |
| `credit_status` on job responses | Show credit status on job status screen |
| Error detail screen | On error tap, call `GET /api/jobs/{id}`, show structured failure info |

---

# Part B — Product Studio Video Refactor

Large redesign of the Product Studio **Video** flow only. Image flow is not affected.

---

## B1. What changes — Before vs After

| Screen area | Before | After |
|-------------|--------|-------|
| Duration | Static label "15 seconds" | Pill toggle: **15s / 30s** |
| Theme input | Searchable dropdown (`/api/themes`) | Free-text textarea (type anything) |
| Garment section | Garment type + Category | **Removed** — Gemini reads from image |
| Model section | Gender + Models + Relation + Ethnicity + Hair + Pose + Age | Gender + Models + Relation only |
| Reference image | Up to 5 images | **Exactly 1 image** |
| Audio toggle | Same | Same |
| Branding / Logo | Same | Same |

---

## B2. Fields REMOVED from video mode

Remove from video screen only. All fields stay on the image screen.

| Field | Was sent as |
|-------|------------|
| Ethnicity | `garment.ethnicity` |
| Hair style | `garment.hair` |
| Pose | `garment.pose` |
| Age range | `garment.age` |
| Garment type | `garment.garment_type` |
| Theme dropdown | `theme_key` |
| Background | `background` |
| Secondary garment | `secondary_garment` |
| Accessories | `accessories` |
| Shoes | `shoes` |
| Inset | `inset` |
| Watermark | `watermark` |

> Gemini AI reads ethnicity, hair, pose, age directly from the uploaded reference image.

---

## B3. Fields ADDED to video mode

| Field | UI | Sends as | Default |
|-------|----|----------|---------|
| Video duration | Pill toggle: "15s" / "30s" | `video.duration_seconds` (`15` or `30`) | `15` |
| Theme description | Free-text textarea, max 500 chars | `theme_custom` (string) | Required |

---

## B4. Fields that STAY (video mode)

| Field | Sends as |
|-------|----------|
| Gender | `segment` |
| Total models | `total_models` |
| Relation | `relation` |
| Reference image (1 only) | `reference_images[0]` |
| Audio toggle | `video.generate_audio` |
| Logo / branding | `video.logo_outro` |

---

## B5. API request — Before vs After

**Before:**
```json
{
  "post_type": "catalog_video_single_prompt",
  "photoshoot": {
    "segment": "women",
    "garment": {
      "garment_type": "kurti",
      "ethnicity": "Indian",
      "hair": "long black",
      "pose": "standing",
      "age": "25-35"
    },
    "theme_key": "festive_outdoor",
    "theme_custom": null
  },
  "video": {
    "generate_audio": true,
    "logo_outro": null
  },
  "reference_images": ["<url1>", "<url2>"]
}
```

**After refactor:**
```json
{
  "post_type": "catalog_video_single_prompt",
  "photoshoot": {
    "segment": "women",
    "garment": {},
    "theme_custom": "Festive outdoor market, warm afternoon light, light breeze"
  },
  "video": {
    "duration_seconds": 15,
    "generate_audio": true,
    "logo_outro": null
  },
  "reference_images": ["<url1>"]
}
```

**What changed:**
- `theme_key` → removed; always use `theme_custom`
- `garment.*` fields (ethnicity, hair, pose, age, garment_type) → not sent
- `video.duration_seconds` → new field, `15` or `30`
- `reference_images` → exactly 1 item

```bash
curl -X POST "https://your-domain.com/api/product-studio/generate" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "post_type": "catalog_video_single_prompt",
    "photoshoot": {
      "segment": "women",
      "garment": {},
      "theme_custom": "Festive outdoor, warm afternoon light"
    },
    "video": {
      "duration_seconds": 15,
      "generate_audio": true
    },
    "reference_images": ["https://your-domain.com/media/uploads/garment.jpg"]
  }'
```

---

## B6. `/api/themes` — no longer called in video mode

- **Image mode:** still call `GET /api/themes?garment_type=...` to load theme dropdown
- **Video mode:** do not call `/api/themes` — show free-text textarea directly

---

## B7. Reference image hint text

Update the image upload hint in video mode:

> "Add exactly 1 garment image. The model must be visible in the frame — AI reads model details automatically."

---

## B8. Video duration — what it means

| User picks | Server generates | Final output |
|-----------|-----------------|-------------|
| 15 seconds | 2 clips × 8s | Trimmed to 15s |
| 30 seconds | 4 clips × 8s | Trimmed to 30s |

Mobile only sends `duration_seconds: 15` or `duration_seconds: 30`. Server handles everything else.

---

## Part B — Summary

| Action | Screen |
|--------|--------|
| Add duration pill toggle (15s / 30s) | Video screen only |
| Replace theme dropdown with free-text textarea (max 500 chars) | Video screen only |
| Remove Ethnicity, Hair, Pose, Age, Garment type | Video screen only |
| Remove Background, Secondary garment, Accessories, Shoes, Inset, Watermark | Video screen only |
| Limit reference image upload to 1 | Video screen only |
| Update image hint text | Video screen only |
| Do not call `/api/themes` | Video screen only |
| Send `video.duration_seconds` in payload | Video API call |
| Send `theme_custom` only (remove `theme_key`) | Video API call |
| Keep all fields unchanged | Image screen — no changes |

---

# Part C — Calendar & Festival Integration

The app can show festival badges on the content calendar. This is a regular authenticated user API — no Super Admin access required.

---

## C1. API — Fetch Festivals for a Date Range

```
GET /api/festivals?from=YYYY-MM-DD&to=YYYY-MM-DD
Authorization: Bearer <token>
```

| Parameter | Type | Required | Notes |
|-----------|------|----------|-------|
| `from` | `YYYY-MM-DD` | Yes | Start of range (inclusive) |
| `to` | `YYYY-MM-DD` | Yes | End of range (inclusive) |

**Max range:** 90 days. Exceeding this returns `400 range_too_large`.
Only active festivals are returned. Inactive ones are Super Admin–only.

---

## C2. Response

```json
[
  {
    "id": "uuid",
    "festival_date": "2026-12-25",
    "name": "Christmas",
    "is_active": true,
    "note": "Major gifting season",
    "created_at": "2026-11-01T10:00:00",
    "updated_at": "2026-11-01T10:00:00"
  },
  {
    "id": "uuid",
    "festival_date": "2026-12-31",
    "name": "New Year's Eve",
    "is_active": true,
    "note": null,
    "created_at": "2026-11-01T10:00:00",
    "updated_at": "2026-11-01T10:00:00"
  }
]
```

Returns `[]` when no festivals fall in the range.

```bash
curl -X GET "https://your-domain.com/api/festivals?from=2026-12-01&to=2026-12-31" \
  -H "Authorization: Bearer <token>"
```

---

## C3. How to integrate

**When to call:** Once per month when the user opens the calendar or navigates to a new month.
Pass `from` = first day of month, `to` = last day of month.

**How to display:**
- Group the response by `festival_date`
- On each calendar day cell, show festival name badges (up to 2 visible)
- 3 or more on one day → show first 2 + "+N more" label
- Tap "+N more" → open bottom sheet listing all festivals for that day with their `note`

---

## C4. Error responses

| Status | Code | When |
|--------|------|------|
| `400` | `range_too_large` | Range exceeds 90 days |
| `400` | `invalid_range` | `to` is before `from` |
| `401` | — | Missing or invalid token |

---

## Part C — Summary

| Action | Detail |
|--------|--------|
| Call `GET /api/festivals?from=&to=` | Once per month on calendar open or month change |
| Show festival badges on day cells | Up to 2 names per day |
| "+N more" on overflow | Bottom sheet with all festivals + notes for that day |
| No create / edit / delete | Read-only for all app users |
