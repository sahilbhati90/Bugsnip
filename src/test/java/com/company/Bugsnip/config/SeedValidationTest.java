package com.company.Bugsnip.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class SeedValidationTest {

    // Reference solver for Two Sum
    private String solveTwoSum(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = Integer.parseInt(tokens[1 + i]);
        }
        int target = Integer.parseInt(tokens[1 + n]);

        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                int first = Math.min(map.get(complement), i);
                int second = Math.max(map.get(complement), i);
                return first + " " + second;
            }
            map.put(nums[i], i);
        }
        throw new IllegalStateException("No solution found");
    }

    // Reference solver for Reverse a String
    private String solveReverseString(String input) {
        return new StringBuilder(input).reverse().toString();
    }

    // Reference solver for Valid Parentheses
    private String solveValidParentheses(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '{' || c == '[') {
                stack.push(c);
            } else {
                if (stack.isEmpty()) return "false";
                char top = stack.pop();
                if (c == ')' && top != '(') return "false";
                if (c == '}' && top != '{') return "false";
                if (c == ']' && top != '[') return "false";
            }
        }
        return stack.isEmpty() ? "true" : "false";
    }

    // Reference solver for Palindrome Number
    private String solvePalindromeNumber(String s) {
        String trimmed = s.trim();
        if (trimmed.startsWith("-")) return "false";
        String rev = new StringBuilder(trimmed).reverse().toString();
        return trimmed.equals(rev) ? "true" : "false";
    }

    // Reference solver for Maximum Subarray (Kadane)
    private String solveMaxSubarray(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = Integer.parseInt(tokens[1 + i]);
        }

        long maxSoFar = nums[0];
        long currentMax = nums[0];
        for (int i = 1; i < n; i++) {
            currentMax = Math.max((long) nums[i], currentMax + nums[i]);
            maxSoFar = Math.max(maxSoFar, currentMax);
        }
        return String.valueOf(maxSoFar);
    }

    // Reference solver for Container With Most Water
    private String solveContainerWithMostWater(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int[] height = new int[n];
        for (int i = 0; i < n; i++) {
            height[i] = Integer.parseInt(tokens[1 + i]);
        }
        int l = 0, r = n - 1;
        long maxWater = 0;
        while (l < r) {
            maxWater = Math.max(maxWater, (long) Math.min(height[l], height[r]) * (r - l));
            if (height[l] < height[r]) {
                l++;
            } else {
                r--;
            }
        }
        return String.valueOf(maxWater);
    }

    // Reference solver for Coin Change
    private String solveCoinChange(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) {
            coins[i] = Integer.parseInt(tokens[1 + i]);
        }
        int amount = Integer.parseInt(tokens[1 + n]);

        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int coin : coins) {
            for (int x = coin; x <= amount; x++) {
                dp[x] = Math.min(dp[x], dp[x - coin] + 1);
            }
        }
        return dp[amount] > amount ? "-1" : String.valueOf(dp[amount]);
    }

    // Reference solver for Trapping Rain Water
    private String solveTrappingRainWater(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int[] height = new int[n];
        for (int i = 0; i < n; i++) {
            height[i] = Integer.parseInt(tokens[1 + i]);
        }
        if (n == 0) return "0";
        int l = 0, r = n - 1;
        int lMax = height[l], rMax = height[r];
        long ans = 0;
        while (l < r) {
            if (lMax < rMax) {
                l++;
                lMax = Math.max(lMax, height[l]);
                ans += (lMax - height[l]);
            } else {
                r--;
                rMax = Math.max(rMax, height[r]);
                ans += (rMax - height[r]);
            }
        }
        return String.valueOf(ans);
    }

    // Reference solver for Sliding Window Maximum
    private String solveSlidingWindowMaximum(String input) {
        String[] tokens = input.trim().split("\\s+");
        int n = Integer.parseInt(tokens[0]);
        int k = Integer.parseInt(tokens[1]);
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = Integer.parseInt(tokens[2 + i]);
        }
        Deque<Integer> q = new ArrayDeque<>();
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        for (int i = 0; i < n; i++) {
            while (!q.isEmpty() && q.peekFirst() <= i - k) {
                q.pollFirst();
            }
            while (!q.isEmpty() && nums[q.peekLast()] <= nums[i]) {
                q.pollLast();
            }
            q.offerLast(i);
            if (i >= k - 1) {
                if (!first) sb.append(" ");
                sb.append(nums[q.peekFirst()]);
                first = false;
            }
        }
        return sb.toString();
    }

    @Test
    @DisplayName("Verify Two Sum all sample and hidden cases")
    void testTwoSumCases() {
        assertEquals("0 1", solveTwoSum("4\n2 7 11 15\n9"));
        assertEquals("1 2", solveTwoSum("3\n3 2 4\n6"));
        assertEquals("0 1", solveTwoSum("2\n3 3\n6"));
        assertEquals("2 4", solveTwoSum("5\n-1 -2 -3 -4 -5\n-8"));
        assertEquals("0 3", solveTwoSum("6\n0 4 3 0 9 2\n0"));
    }

    @Test
    @DisplayName("Verify Reverse a String all sample and hidden cases")
    void testReverseStringCases() {
        assertEquals("olleh", solveReverseString("hello"));
        assertEquals("pinsguB", solveReverseString("Bugsnip"));
        assertEquals("a", solveReverseString("a"));
        assertEquals("racecar", solveReverseString("racecar"));
        assertEquals("0987654321", solveReverseString("1234567890"));
    }

    @Test
    @DisplayName("Verify Valid Parentheses all sample and hidden cases")
    void testValidParenthesesCases() {
        assertEquals("true", solveValidParentheses("()"));
        assertEquals("true", solveValidParentheses("()[]{}"));
        assertEquals("false", solveValidParentheses("(]"));
        assertEquals("false", solveValidParentheses("([)]"));
        assertEquals("true", solveValidParentheses("{[]}"));
    }

    @Test
    @DisplayName("Verify Palindrome Number all sample and hidden cases")
    void testPalindromeNumberCases() {
        assertEquals("true", solvePalindromeNumber("121"));
        assertEquals("false", solvePalindromeNumber("-121"));
        assertEquals("false", solvePalindromeNumber("10"));
        assertEquals("true", solvePalindromeNumber("0"));
        assertEquals("true", solvePalindromeNumber("1234321"));
    }

    @Test
    @DisplayName("Verify Maximum Subarray all sample and hidden cases")
    void testMaxSubarrayCases() {
        assertEquals("6", solveMaxSubarray("9\n-2 1 -3 4 -1 2 1 -5 4"));
        assertEquals("1", solveMaxSubarray("1\n1"));
        assertEquals("23", solveMaxSubarray("5\n5 4 -1 7 8"));
        assertEquals("-1", solveMaxSubarray("4\n-1 -2 -3 -4"));
        assertEquals("-1", solveMaxSubarray("6\n-2 -1 -3 -4 -1 -2"));
    }

    @Test
    @DisplayName("Verify Container With Most Water all sample and hidden cases")
    void testContainerWithMostWaterCases() {
        assertEquals("49", solveContainerWithMostWater("9\n1 8 6 2 5 4 8 3 7"));
        assertEquals("1", solveContainerWithMostWater("2\n1 1"));
        assertEquals("16", solveContainerWithMostWater("5\n4 3 2 1 4"));
        assertEquals("4", solveContainerWithMostWater("4\n1 2 4 3"));
        assertEquals("1000", solveContainerWithMostWater("6\n1 1000 1000 1 1 1"));
    }

    @Test
    @DisplayName("Verify Coin Change all sample and hidden cases")
    void testCoinChangeCases() {
        assertEquals("3", solveCoinChange("3\n1 2 5\n11"));
        assertEquals("-1", solveCoinChange("1\n2\n3"));
        assertEquals("0", solveCoinChange("1\n1\n0"));
        assertEquals("6", solveCoinChange("4\n1 5 10 25\n63"));
        assertEquals("-1", solveCoinChange("3\n2 4 6\n15"));
    }

    @Test
    @DisplayName("Verify Trapping Rain Water all sample and hidden cases")
    void testTrappingRainWaterCases() {
        assertEquals("6", solveTrappingRainWater("12\n0 1 0 2 1 0 1 3 2 1 2 1"));
        assertEquals("9", solveTrappingRainWater("6\n4 2 0 3 2 5"));
        assertEquals("2", solveTrappingRainWater("3\n3 0 2"));
        assertEquals("0", solveTrappingRainWater("5\n1 2 3 4 5"));
        assertEquals("13", solveTrappingRainWater("7\n5 4 1 2 1 4 5"));
    }

    @Test
    @DisplayName("Verify Sliding Window Maximum all sample and hidden cases")
    void testSlidingWindowMaximumCases() {
        assertEquals("3 3 5 5 6 7", solveSlidingWindowMaximum("8 3\n1 3 -1 -3 5 3 6 7"));
        assertEquals("1", solveSlidingWindowMaximum("1 1\n1"));
        assertEquals("11 11 8", solveSlidingWindowMaximum("4 2\n9 11 8 5"));
        assertEquals("8", solveSlidingWindowMaximum("5 5\n7 2 4 8 1"));
        assertEquals("-1 -2 -3 -4", solveSlidingWindowMaximum("6 3\n-1 -2 -3 -4 -5 -6"));
    }
}

