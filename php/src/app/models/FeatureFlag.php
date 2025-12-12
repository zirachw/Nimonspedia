<?php

class FeatureFlag extends Model
{
    protected string $table = 'user_feature_access';

    public function isEnabled($flagName, $userId = null)
    {
        $flags = $this->query(
            "SELECT is_enabled, user_id FROM user_feature_access WHERE feature_name = ? AND (user_id IS NULL OR user_id = ?) ORDER BY feature_name",
            [$flagName, $userId]
        );

        if (!$flags || count($flags) === 0) {
            return true;
        }

        foreach ($flags as $flag) {
            if (!(bool) $flag['is_enabled']) {
                return false;
            }
        }

        return true;
    }

    public function getUserFlag($userId, $flagName)
    {
        $result = $this->query(
            "SELECT * FROM user_feature_access WHERE feature_name = ? AND user_id = ?",
            [$flagName, $userId]
        );

        return $result && count($result) > 0 ? $result[0] : null;
    }

    public function getGlobalFlag($flagName)
    {
        $result = $this->query(
            "SELECT * FROM user_feature_access WHERE feature_name = ? AND user_id IS NULL",
            [$flagName]
        );

        return $result && count($result) > 0 ? $result[0] : null;
    }
}
