package com.banking.dto;

public class UpdateProfileRequest {
    private String phoneNumber;
    private String address;

    public UpdateProfileRequest() {
    }

    public UpdateProfileRequest(String phoneNumber, String address) {
        this.phoneNumber = phoneNumber;
        this.address = address;
    }

    public static UpdateProfileRequestBuilder builder() {
        return new UpdateProfileRequestBuilder();
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public static class UpdateProfileRequestBuilder {
        private String phoneNumber;
        private String address;

        UpdateProfileRequestBuilder() {
        }

        public UpdateProfileRequestBuilder phoneNumber(String phoneNumber) {
            this.phoneNumber = phoneNumber;
            return this;
        }

        public UpdateProfileRequestBuilder address(String address) {
            this.address = address;
            return this;
        }

        public UpdateProfileRequest build() {
            return new UpdateProfileRequest(phoneNumber, address);
        }

        public String toString() {
            return "UpdateProfileRequest.UpdateProfileRequestBuilder(phoneNumber=" + this.phoneNumber
                    + ", address=" + this.address + ")";
        }
    }
}
