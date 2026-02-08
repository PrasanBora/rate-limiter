local key              = KEYS[1]
local max_tokens       = tonumber(ARGV[1])
local refill_rate      = tonumber(ARGV[2])
local refill_interval  = tonumber(ARGV[3])
local now              = tonumber(ARGV[4])
local ttl_ms           = tonumber(ARGV[5])

-- Read current bucket state
local bucket = redis.call('HMGET', key, 't', 'ts')
local tokens = tonumber(bucket[1])
local last_refill = tonumber(bucket[2])

-- Initialize on first request
if tokens == nil or last_refill == nil then
    tokens = max_tokens
    last_refill = now
end

-- Calculate tokens to add since last refill
local elapsed = now - last_refill
if elapsed > 0 and refill_interval > 0 then
    local intervals_passed = math.floor(elapsed / refill_interval)
    if intervals_passed > 0 then
        tokens = math.min(max_tokens, tokens + (intervals_passed * refill_rate))
        last_refill = last_refill + (intervals_passed * refill_interval)
    end
end

-- Attempt to consume one token
if tokens >= 1 then
    tokens = tokens - 1
    redis.call('HMSET', key, 't', tostring(tokens), 'ts', tostring(last_refill))
    redis.call('PEXPIRE', key, ttl_ms)
    return {1, math.floor(tokens), 0}
else
    redis.call('HMSET', key, 't', tostring(tokens), 'ts', tostring(last_refill))
    redis.call('PEXPIRE', key, ttl_ms)
    -- Calculate retry_after
    local elapsed_in_current = now - last_refill
    local retry_after = refill_interval - elapsed_in_current
    if retry_after < 0 then retry_after = 0 end
    return {0, 0, math.ceil(retry_after)}
end
