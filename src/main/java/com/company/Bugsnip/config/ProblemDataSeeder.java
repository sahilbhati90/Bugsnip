package com.company.Bugsnip.config;

import com.company.Bugsnip.entity.Difficulty;
import com.company.Bugsnip.entity.Problem;
import com.company.Bugsnip.entity.StarterCode;
import com.company.Bugsnip.entity.TestCase;
import com.company.Bugsnip.repository.ProblemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class ProblemDataSeeder {

    private final ProblemRepository problemRepository;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedProblemsIfEmpty() {
        List<Problem> problems = Arrays.asList(
                createTwoSumProblem(),
                createReverseStringProblem(),
                createValidParenthesesProblem(),
                createPalindromeNumberProblem(),
                createMaximumSubarrayProblem(),
                createContainerWithMostWaterProblem(),
                createCoinChangeProblem(),
                createTrappingRainWaterProblem(),
                createSlidingWindowMaximumProblem()
        );

        for (Problem p : problems) {
            problemRepository.findBySlug(p.getSlug()).ifPresentOrElse(
                    existing -> {
                        existing.setProblemNumber(p.getProblemNumber());
                        existing.setTitle(p.getTitle());
                        existing.setDescription(p.getDescription());
                        existing.setDifficulty(p.getDifficulty());
                        existing.setTags(new ArrayList<>(p.getTags()));
                        existing.setConstraintsText(p.getConstraintsText());
                        existing.setTimeLimitMs(p.getTimeLimitMs());
                        existing.setMemoryLimitKb(p.getMemoryLimitKb());
                        problemRepository.save(existing);
                        log.info("Idempotently updated problem statement and metadata for slug: {}", p.getSlug());
                    },
                    () -> {
                        problemRepository.save(p);
                        log.info("Seeded new problem for slug: {}", p.getSlug());
                    }
            );
        }
    }

    private Problem createTwoSumProblem() {
        Problem problem = Problem.builder()
                .problemNumber(1)
                .slug("two-sum")
                .title("Two Sum")
                .difficulty(Difficulty.EASY)
                .tags(Arrays.asList("Array", "Hash Table"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 2 <= nums.length <= 10^4\n- -10^9 <= nums[i] <= 10^9\n- -10^9 <= target <= 10^9\n- Only one valid answer exists.")
                .description("""
Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

To ensure a unique output, output the two 0-based indices separated by a single space, in ascending order: `i j` where `i < j`.

### Input Format
- Line 1: An integer `n`, the length of the array `nums`.
- Line 2: `n` space-separated integers representing `nums`.
- Line 3: An integer `target`.

### Output Format
- Print two space-separated integers `i j` (`i < j`), the indices of the two numbers that add up to `target`.

### Example 1
**Input:**
```
4
2 7 11 15
9
```
**Output:**
```
0 1
```
**Explanation:** `nums[0] + nums[1] == 2 + 7 == 9`, so we return `0 1`.

### Example 2
**Input:**
```
3
3 2 4
6
```
**Output:**
```
1 2
```
**Explanation:** `nums[1] + nums[2] == 2 + 4 == 6`, so we return `1 2`.

### Example 3
**Input:**
```
2
3 3
6
```
**Output:**
```
0 1
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "4\n2 7 11 15\n9", "0 1", true, 0);
        addTestCase(problem, "3\n3 2 4\n6", "1 2", true, 1);
        addTestCase(problem, "2\n3 3\n6", "0 1", false, 2);
        addTestCase(problem, "5\n-1 -2 -3 -4 -5\n-8", "2 4", false, 3);
        addTestCase(problem, "6\n0 4 3 0 9 2\n0", "0 3", false, 4);

        addStarterCode(problem, "python", """
import sys

def two_sum(n, nums, target):
    # Write your solution here
    # Return a tuple or list of two indices [i, j] with i < j
    pass

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    nums = [int(x) for x in input_data[1:n+1]]
    target = int(input_data[n+1])

    result = two_sum(n, nums, target)
    if result:
        i, j = sorted(result)
        print(f"{i} {j}")

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.*;

public class Main {
    public static int[] twoSum(int n, int[] nums, int target) {
        // Write your solution here
        // Return two indices {i, j} with i < j
        return new int[]{0, 0};
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = sc.nextInt();
        }
        int target = sc.nextInt();

        int[] result = twoSum(n, nums, target);
        if (result != null && result.length == 2) {
            int first = Math.min(result[0], result[1]);
            int second = Math.max(result[0], result[1]);
            System.out.println(first + " " + second);
        }
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

pair<int, int> twoSum(int n, const vector<int>& nums, int target) {
    // Write your solution here
    // Return pair<int, int>(i, j) with i < j
    return {0, 0};
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) {
        cin >> nums[i];
    }
    int target;
    cin >> target;

    auto result = twoSum(n, nums, target);
    int first = min(result.first, result.second);
    int second = max(result.first, result.second);
    cout << first << " " << second << "\\n";

    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function twoSum(n, nums, target) {
    // Write your solution here
    // Return an array [i, j] with i < j
    return [0, 0];
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 3 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const nums = [];
    for (let i = 1; i <= n; i++) {
        nums.push(parseInt(input[i], 10));
    }
    const target = parseInt(input[n + 1], 10);

    const result = twoSum(n, nums, target);
    if (result) {
        const sorted = result.sort((a, b) => a - b);
        console.log(`${sorted[0]} ${sorted[1]}`);
    }
}

main();
""");

        return problem;
    }

    private Problem createReverseStringProblem() {
        Problem problem = Problem.builder()
                .problemNumber(2)
                .slug("reverse-a-string")
                .title("Reverse a String")
                .difficulty(Difficulty.EASY)
                .tags(Arrays.asList("String", "Two Pointers"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= s.length <= 10^5\n- s consists of printable ASCII characters.")
                .description("""
Write a function that reverses a given string.

The input is provided on a single line. Output the reversed string on a single line.

### Input Format
- A single line containing the string `s`.

### Output Format
- Print the reversed string on a single line.

### Example 1
**Input:**
```
hello
```
**Output:**
```
olleh
```

### Example 2
**Input:**
```
Bugsnip
```
**Output:**
```
pinsguB
```

### Example 3
**Input:**
```
racecar
```
**Output:**
```
racecar
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "hello", "olleh", true, 0);
        addTestCase(problem, "Bugsnip", "pinsguB", true, 1);
        addTestCase(problem, "a", "a", false, 2);
        addTestCase(problem, "racecar", "racecar", false, 3);
        addTestCase(problem, "1234567890", "0987654321", false, 4);

        addStarterCode(problem, "python", """
import sys

def reverse_string(s: str) -> str:
    # Write your solution here
    pass

def main():
    s = sys.stdin.readline().rstrip('\\r\\n')
    print(reverse_string(s))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.Scanner;

public class Main {
    public static String reverseString(String s) {
        // Write your solution here
        return "";
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String s = sc.nextLine();
            System.out.println(reverseString(s));
        }
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <string>

using namespace std;

string reverseString(string s) {
    // Write your solution here
    return "";
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    string s;
    if (getline(cin, s)) {
        cout << reverseString(s) << "\\n";
    }
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function reverseString(s) {
    // Write your solution here
    return "";
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').replace(/[\\r\\n]+$/, '');
    console.log(reverseString(input));
}

main();
""");

        return problem;
    }

    private Problem createValidParenthesesProblem() {
        Problem problem = Problem.builder()
                .problemNumber(3)
                .slug("valid-parentheses")
                .title("Valid Parentheses")
                .difficulty(Difficulty.EASY)
                .tags(Arrays.asList("String", "Stack"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= s.length <= 10^4\n- s consists of parentheses only '()[]{}'.")
                .description("""
Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

### Input Format
- A single line containing the string `s`.

### Output Format
- Print `true` if the string is valid, or `false` otherwise.

### Example 1
**Input:**
```
()
```
**Output:**
```
true
```

### Example 2
**Input:**
```
()[]{}
```
**Output:**
```
true
```

### Example 3
**Input:**
```
(]
```
**Output:**
```
false
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "()", "true", true, 0);
        addTestCase(problem, "()[]{}", "true", true, 1);
        addTestCase(problem, "(]", "false", false, 2);
        addTestCase(problem, "([)]", "false", false, 3);
        addTestCase(problem, "{[]}", "true", false, 4);

        addStarterCode(problem, "python", """
import sys

def is_valid(s: str) -> bool:
    # Write your solution here
    pass

def main():
    s = sys.stdin.readline().strip()
    result = is_valid(s)
    print("true" if result else "false")

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.Scanner;

public class Main {
    public static boolean isValid(String s) {
        // Write your solution here
        return false;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String s = sc.nextLine().trim();
            System.out.println(isValid(s) ? "true" : "false");
        }
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <string>

using namespace std;

bool isValid(const string& s) {
    // Write your solution here
    return false;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    string s;
    if (cin >> s) {
        cout << (isValid(s) ? "true" : "false") << "\\n";
    }
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function isValid(s) {
    // Write your solution here
    return false;
}

function main() {
    const s = fs.readFileSync(0, 'utf-8').trim();
    console.log(isValid(s) ? "true" : "false");
}

main();
""");

        return problem;
    }

    private Problem createPalindromeNumberProblem() {
        Problem problem = Problem.builder()
                .problemNumber(4)
                .slug("palindrome-number")
                .title("Palindrome Number")
                .difficulty(Difficulty.EASY)
                .tags(Arrays.asList("Math"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- -2^31 <= x <= 2^31 - 1")
                .description("""
Given an integer `x`, return `true` if `x` is a palindrome, and `false` otherwise.

An integer is a palindrome when it reads the same backward as forward. For example, `121` is a palindrome while `123` is not. Negative numbers are not palindromes because `-121` reads `121-` backward.

### Input Format
- A single line containing an integer `x`.

### Output Format
- Print `true` if `x` is a palindrome, or `false` otherwise.

### Example 1
**Input:**
```
121
```
**Output:**
```
true
```

### Example 2
**Input:**
```
-121
```
**Output:**
```
false
```
**Explanation:** From left to right, it reads -121. From right to left, it becomes 121-. Therefore it is not a palindrome.

### Example 3
**Input:**
```
10
```
**Output:**
```
false
```
**Explanation:** Reads 01 from right to left. Therefore it is not a palindrome.
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "121", "true", true, 0);
        addTestCase(problem, "-121", "false", true, 1);
        addTestCase(problem, "10", "false", false, 2);
        addTestCase(problem, "0", "true", false, 3);
        addTestCase(problem, "1234321", "true", false, 4);

        addStarterCode(problem, "python", """
import sys

def is_palindrome(x: int) -> bool:
    # Write your solution here
    pass

def main():
    line = sys.stdin.readline().strip()
    if not line:
        return
    x = int(line)
    print("true" if is_palindrome(x) else "false")

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.Scanner;

public class Main {
    public static boolean isPalindrome(int x) {
        // Write your solution here
        return false;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int x = sc.nextInt();
            System.out.println(isPalindrome(x) ? "true" : "false");
        }
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>

using namespace std;

bool isPalindrome(int x) {
    // Write your solution here
    return false;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int x;
    if (cin >> x) {
        cout << (isPalindrome(x) ? "true" : "false") << "\\n";
    }
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function isPalindrome(x) {
    // Write your solution here
    return false;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim();
    if (!input) return;
    const x = parseInt(input, 10);
    console.log(isPalindrome(x) ? "true" : "false");
}

main();
""");

        return problem;
    }

    private Problem createMaximumSubarrayProblem() {
        Problem problem = Problem.builder()
                .problemNumber(5)
                .slug("maximum-subarray")
                .title("Maximum Subarray")
                .difficulty(Difficulty.MEDIUM)
                .tags(Arrays.asList("Array", "Divide and Conquer", "Dynamic Programming"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= n <= 10^5\n- -10^4 <= nums[i] <= 10^4")
                .description("""
Given an integer array `nums`, find the subarray with the largest sum, and return its sum.

A **subarray** is a contiguous non-empty sequence of elements within an array.

### Input Format
- Line 1: An integer `n`, the length of the array `nums`.
- Line 2: `n` space-separated integers representing `nums`.

### Output Format
- Print a single integer representing the maximum subarray sum.

### Example 1
**Input:**
```
9
-2 1 -3 4 -1 2 1 -5 4
```
**Output:**
```
6
```
**Explanation:** The subarray `[4, -1, 2, 1]` has the largest sum `6`.

### Example 2
**Input:**
```
1
1
```
**Output:**
```
1
```
**Explanation:** The subarray `[1]` has the largest sum `1`.

### Example 3
**Input:**
```
5
5 4 -1 7 8
```
**Output:**
```
23
```
**Explanation:** The subarray `[5, 4, -1, 7, 8]` has the largest sum `23`.
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "9\n-2 1 -3 4 -1 2 1 -5 4", "6", true, 0);
        addTestCase(problem, "1\n1", "1", true, 1);
        addTestCase(problem, "5\n5 4 -1 7 8", "23", false, 2);
        addTestCase(problem, "4\n-1 -2 -3 -4", "-1", false, 3);
        addTestCase(problem, "6\n-2 -1 -3 -4 -1 -2", "-1", false, 4);

        addStarterCode(problem, "python", """
import sys

def max_sub_array(n: int, nums: list[int]) -> int:
    # Write your solution here
    pass

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    nums = [int(x) for x in input_data[1:n+1]]
    print(max_sub_array(n, nums))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.Scanner;

public class Main {
    public static int maxSubArray(int n, int[] nums) {
        // Write your solution here
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = sc.nextInt();
        }
        System.out.println(maxSubArray(n, nums));
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>

using namespace std;

int maxSubArray(int n, const vector<int>& nums) {
    // Write your solution here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) {
        cin >> nums[i];
    }
    cout << maxSubArray(n, nums) << "\\n";
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function maxSubArray(n, nums) {
    // Write your solution here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 2 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const nums = [];
    for (let i = 1; i <= n; i++) {
        nums.push(parseInt(input[i], 10));
    }
    console.log(maxSubArray(n, nums));
}

main();
""");

        return problem;
    }

    private Problem createContainerWithMostWaterProblem() {
        Problem problem = Problem.builder()
                .problemNumber(6)
                .slug("container-with-most-water")
                .title("Container With Most Water")
                .difficulty(Difficulty.MEDIUM)
                .tags(Arrays.asList("Array", "Two Pointers", "Greedy"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 2 <= n <= 10^5\n- 0 <= height[i] <= 10^4")
                .description("""
You are given an integer array `height` of length `n`. There are `n` vertical lines drawn such that the two endpoints of the `i`-th line are `(i, 0)` and `(i, height[i])`.

Find two lines that together with the x-axis form a container, such that the container contains the most water.

Return the maximum amount of water a container can store.

Notice that you may not slant the container.

### Input Format
- Line 1: An integer `n`, the length of the array `height`.
- Line 2: `n` space-separated integers representing `height`.

### Output Format
- Print a single integer representing the maximum water container area.

### Example 1
**Input:**
```
9
1 8 6 2 5 4 8 3 7
```
**Output:**
```
49
```
**Explanation:** The vertical lines are represented by array `[1,8,6,2,5,4,8,3,7]`. In this case, the max area of water the container can contain is `49` (between index 1 with height 8 and index 8 with height 7).

### Example 2
**Input:**
```
2
1 1
```
**Output:**
```
1
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "9\n1 8 6 2 5 4 8 3 7", "49", true, 0);
        addTestCase(problem, "2\n1 1", "1", true, 1);
        addTestCase(problem, "5\n4 3 2 1 4", "16", false, 2);
        addTestCase(problem, "4\n1 2 4 3", "4", false, 3);
        addTestCase(problem, "6\n1 1000 1000 1 1 1", "1000", false, 4);

        addStarterCode(problem, "python", """
import sys

def max_area(n, height):
    # Write your solution here
    return 0

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    height = [int(x) for x in input_data[1:n+1]]

    print(max_area(n, height))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.*;

public class Main {
    public static int maxArea(int n, int[] height) {
        // Write your solution here
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] height = new int[n];
        for (int i = 0; i < n; i++) {
            height[i] = sc.nextInt();
        }
        System.out.println(maxArea(n, height));
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int maxArea(int n, const vector<int>& height) {
    // Write your solution here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> height(n);
    for (int i = 0; i < n; i++) {
        cin >> height[i];
    }
    cout << maxArea(n, height) << "\\n";
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function maxArea(n, height) {
    // Write your solution here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 2 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const height = [];
    for (let i = 1; i <= n; i++) {
        height.push(parseInt(input[i], 10));
    }
    console.log(maxArea(n, height));
}

main();
""");

        return problem;
    }

    private Problem createCoinChangeProblem() {
        Problem problem = Problem.builder()
                .problemNumber(7)
                .slug("coin-change")
                .title("Coin Change")
                .difficulty(Difficulty.MEDIUM)
                .tags(Arrays.asList("Array", "Dynamic Programming", "Breadth-First Search"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= coins.length <= 12\n- 1 <= coins[i] <= 2^31 - 1\n- 0 <= amount <= 10^4")
                .description("""
You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money.

Return the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return `-1`.

You may assume that you have an infinite number of each kind of coin.

### Input Format
- Line 1: An integer `n`, the number of coin denominations.
- Line 2: `n` space-separated integers representing `coins`.
- Line 3: An integer `amount`.

### Output Format
- Print a single integer representing the fewest number of coins needed, or `-1` if impossible.

### Example 1
**Input:**
```
3
1 2 5
11
```
**Output:**
```
3
```
**Explanation:** `11 = 5 + 5 + 1` (3 coins).

### Example 2
**Input:**
```
1
2
3
```
**Output:**
```
-1
```
**Explanation:** The amount of 3 cannot be made up by coins of 2.

### Example 3
**Input:**
```
1
1
0
```
**Output:**
```
0
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "3\n1 2 5\n11", "3", true, 0);
        addTestCase(problem, "1\n2\n3", "-1", true, 1);
        addTestCase(problem, "1\n1\n0", "0", false, 2);
        addTestCase(problem, "4\n1 5 10 25\n63", "6", false, 3);
        addTestCase(problem, "3\n2 4 6\n15", "-1", false, 4);

        addStarterCode(problem, "python", """
import sys

def coin_change(n, coins, amount):
    # Write your solution here
    return -1

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    coins = [int(x) for x in input_data[1:n+1]]
    amount = int(input_data[n+1])

    print(coin_change(n, coins, amount))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.*;

public class Main {
    public static int coinChange(int n, int[] coins, int amount) {
        // Write your solution here
        return -1;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) {
            coins[i] = sc.nextInt();
        }
        int amount = sc.nextInt();
        System.out.println(coinChange(n, coins, amount));
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int coinChange(int n, const vector<int>& coins, int amount) {
    // Write your solution here
    return -1;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> coins(n);
    for (int i = 0; i < n; i++) {
        cin >> coins[i];
    }
    int amount;
    cin >> amount;
    cout << coinChange(n, coins, amount) << "\\n";
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function coinChange(n, coins, amount) {
    // Write your solution here
    return -1;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 3 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const coins = [];
    for (let i = 1; i <= n; i++) {
        coins.push(parseInt(input[i], 10));
    }
    const amount = parseInt(input[n + 1], 10);
    console.log(coinChange(n, coins, amount));
}

main();
""");

        return problem;
    }

    private Problem createTrappingRainWaterProblem() {
        Problem problem = Problem.builder()
                .problemNumber(8)
                .slug("trapping-rain-water")
                .title("Trapping Rain Water")
                .difficulty(Difficulty.HARD)
                .tags(Arrays.asList("Array", "Two Pointers", "Dynamic Programming", "Stack"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= n <= 2 * 10^4\n- 0 <= height[i] <= 10^5")
                .description("""
Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.

### Input Format
- Line 1: An integer `n`, the length of the elevation map array.
- Line 2: `n` space-separated integers representing `height`.

### Output Format
- Print a single integer representing the total amount of water trapped.

### Example 1
**Input:**
```
12
0 1 0 2 1 0 1 3 2 1 2 1
```
**Output:**
```
6
```
**Explanation:** The elevation map is represented by array `[0,1,0,2,1,0,1,3,2,1,2,1]`. In this case, 6 units of rain water are being trapped.

### Example 2
**Input:**
```
6
4 2 0 3 2 5
```
**Output:**
```
9
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "12\n0 1 0 2 1 0 1 3 2 1 2 1", "6", true, 0);
        addTestCase(problem, "6\n4 2 0 3 2 5", "9", true, 1);
        addTestCase(problem, "3\n3 0 2", "2", false, 2);
        addTestCase(problem, "5\n1 2 3 4 5", "0", false, 3);
        addTestCase(problem, "7\n5 4 1 2 1 4 5", "13", false, 4);

        addStarterCode(problem, "python", """
import sys

def trap(n, height):
    # Write your solution here
    return 0

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    height = [int(x) for x in input_data[1:n+1]]

    print(trap(n, height))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.*;

public class Main {
    public static int trap(int n, int[] height) {
        // Write your solution here
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] height = new int[n];
        for (int i = 0; i < n; i++) {
            height[i] = sc.nextInt();
        }
        System.out.println(trap(n, height));
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int trap(int n, const vector<int>& height) {
    // Write your solution here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> height(n);
    for (int i = 0; i < n; i++) {
        cin >> height[i];
    }
    cout << trap(n, height) << "\\n";
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function trap(n, height) {
    // Write your solution here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 2 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const height = [];
    for (let i = 1; i <= n; i++) {
        height.push(parseInt(input[i], 10));
    }
    console.log(trap(n, height));
}

main();
""");

        return problem;
    }

    private Problem createSlidingWindowMaximumProblem() {
        Problem problem = Problem.builder()
                .problemNumber(9)
                .slug("sliding-window-maximum")
                .title("Sliding Window Maximum")
                .difficulty(Difficulty.HARD)
                .tags(Arrays.asList("Array", "Queue", "Sliding Window", "Monotonic Queue"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .constraintsText("- 1 <= n <= 10^5\n- 1 <= k <= n\n- -10^4 <= nums[i] <= 10^4")
                .description("""
You are given an array of integers `nums`, there is a sliding window of size `k` which is moving from the very left of the array to the very right. You can only see the `k` numbers in the window. Each time the sliding window moves right by one position.

Return the max sliding window.

### Input Format
- Line 1: Two space-separated integers `n` and `k`, where `n` is the length of `nums` and `k` is the window size.
- Line 2: `n` space-separated integers representing `nums`.

### Output Format
- Print space-separated integers representing the maximum value in each window from left to right.

### Example 1
**Input:**
```
8 3
1 3 -1 -3 5 3 6 7
```
**Output:**
```
3 3 5 5 6 7
```
**Explanation:**
```
Window position                Max
---------------               -----
[1  3  -1] -3  5  3  6  7       3
 1 [3  -1  -3] 5  3  6  7       3
 1  3 [-1  -3  5] 3  6  7       5
 1  3  -1 [-3  5  3] 6  7       5
 1  3  -1  -3 [5  3  6] 7       6
 1  3  -1  -3  5 [3  6  7]      7
```

### Example 2
**Input:**
```
1 1
1
```
**Output:**
```
1
```
""")
                .testCases(new ArrayList<>())
                .starterCodes(new ArrayList<>())
                .build();

        addTestCase(problem, "8 3\n1 3 -1 -3 5 3 6 7", "3 3 5 5 6 7", true, 0);
        addTestCase(problem, "1 1\n1", "1", true, 1);
        addTestCase(problem, "4 2\n9 11 8 5", "11 11 8", false, 2);
        addTestCase(problem, "5 5\n7 2 4 8 1", "8", false, 3);
        addTestCase(problem, "6 3\n-1 -2 -3 -4 -5 -6", "-1 -2 -3 -4", false, 4);

        addStarterCode(problem, "python", """
import sys
from collections import deque

def max_sliding_window(n, k, nums):
    # Write your solution here
    # Return a list of integers
    return []

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    k = int(input_data[1])
    nums = [int(x) for x in input_data[2:2+n]]

    result = max_sliding_window(n, k, nums)
    print(" ".join(map(str, result)))

if __name__ == '__main__':
    main()
""");

        addStarterCode(problem, "java", """
import java.util.*;

public class Main {
    public static int[] maxSlidingWindow(int n, int k, int[] nums) {
        // Write your solution here
        // Return an array of size n - k + 1
        return new int[0];
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = sc.nextInt();
        }
        int[] result = maxSlidingWindow(n, k, nums);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < result.length; i++) {
            if (i > 0) sb.append(" ");
            sb.append(result[i]);
        }
        System.out.println(sb.toString());
    }
}
""");

        addStarterCode(problem, "cpp", """
#include <iostream>
#include <vector>
#include <deque>

using namespace std;

vector<int> maxSlidingWindow(int n, int k, const vector<int>& nums) {
    // Write your solution here
    // Return a vector of size n - k + 1
    return {};
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) {
        cin >> nums[i];
    }
    vector<int> result = maxSlidingWindow(n, k, nums);
    for (size_t i = 0; i < result.size(); i++) {
        if (i > 0) cout << " ";
        cout << result[i];
    }
    cout << "\\n";
    return 0;
}
""");

        addStarterCode(problem, "javascript", """
const fs = require('fs');

function maxSlidingWindow(n, k, nums) {
    // Write your solution here
    // Return an array of numbers
    return [];
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 3 || input[0] === '') return;

    const n = parseInt(input[0], 10);
    const k = parseInt(input[1], 10);
    const nums = [];
    for (let i = 0; i < n; i++) {
        nums.push(parseInt(input[2 + i], 10));
    }
    const result = maxSlidingWindow(n, k, nums);
    console.log(result.join(' '));
}

main();
""");

        return problem;
    }

    private void addTestCase(Problem problem, String input, String expectedOutput, boolean isSample, int orderIndex) {
        TestCase tc = TestCase.builder()
                .problem(problem)
                .input(input)
                .expectedOutput(expectedOutput)
                .isSample(isSample)
                .orderIndex(orderIndex)
                .build();
        problem.getTestCases().add(tc);
    }

    private void addStarterCode(Problem problem, String language, String code) {
        StarterCode sc = StarterCode.builder()
                .problem(problem)
                .language(language)
                .code(code)
                .build();
        problem.getStarterCodes().add(sc);
    }
}
