curl --location 'localhost:8000/administrations/v1/customers/?is_active=true&page=1&page_size=20' \
--header 'Authorization: Bearer '



curl --location 'localhost:8000/administrations/v1/customers/1/' \
--header 'Authorization: Bearer '

curl --location --request POST 'localhost:8000/administrations/v1/customers/1/suspend/' \
--header 'Authorization: Bearer '

curl --location --request POST 'localhost:8000/administrations/v1/customers/1/reactivate/' \
--header 'Authorization: Bearer '

# List / search (approval_status=pending|approved|rejected; is_active=true|false)
curl -X GET "$BASE_URL/administrations/v1/riders/?approval_status=pending&search=tunde&page=1" \
  -H "Authorization: Bearer $TOKEN"

# Profile + documents (S3 links valid 1 hour)
curl -X GET "$BASE_URL/administrations/v1/riders/7/" \
  -H "Authorization: Bearer $TOKEN"

# Verification status
curl -X GET "$BASE_URL/administrations/v1/riders/7/verification-status/" \
  -H "Authorization: Bearer $TOKEN"

# Approve (existing endpoint: no v1, no trailing slash)
curl -X POST "$BASE_URL/administrations/approve/rider/7" \
  -H "Authorization: Bearer $TOKEN"

# Reject (reason required)
curl -X POST "$BASE_URL/administrations/v1/riders/7/reject/" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Driver licence is expired. Please upload a valid licence."}'

# Suspend / reactivate
curl -X POST "$BASE_URL/administrations/v1/riders/7/suspend/" \
  -H "Authorization: Bearer $TOKEN"

curl -X POST "$BASE_URL/administrations/v1/riders/7/reactivate/" \
  -H "Authorization: Bearer $TOKEN"