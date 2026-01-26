package com.fintrack.app;

import com.getcapacitor.Bridge;

public class BridgeHolder {
    private static Bridge bridge;

    public static void setBridge(Bridge b) {
        bridge = b;
    }

    public static Bridge getBridge() {
        return bridge;
    }
}