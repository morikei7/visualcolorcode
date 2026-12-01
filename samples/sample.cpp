#include <vector>
#include <string>

// Sample for trying out Visual Color Code (動作確認用サンプル)
int validateInventory(std::vector<Item>& items, Report& report) {
    int errors = 0;
    for (auto& item : items) {
        if (item.quantity < 0) {
            errors++;
            continue;
        }
        switch (item.category) {
            case Category::Food:
                if (item.expiry < today()) {
                    for (auto& lot : item.lots) {
                        if (lot.expired()) {
                            report.addExpired(lot);
                        }
                    }
                }
                break;
            case Category::Tool:
                report.tools++;
                break;
            default:
                report.others++;
        }
    }
    return errors;
}

void syncWithServer(Connection& conn, Queue& queue) {
    int retries = 0;
    while (!queue.empty()) {
        Message msg = queue.front();
        try {
            conn.send(msg);
            queue.pop();
            retries = 0;
        } catch (const NetworkError& e) {
            retries++;
            if (retries > 3) {
                log("giving up: " + msg.id);
                queue.pop();
            } else {
                sleep(retries * 100);
            }
        }
    }
}
